/**
 * Handlers de ingest mock (casadobud).
 *
 * BLOQUEIO Companion: payloads reais virão da outbox/Realtime do app.
 * Aqui só simulamos o contrato para UI e testes locais.
 */

import { COMPANION_BLOCKER_PREFIX } from './integration.constants';
import { correlationId } from './integration.utils';
import type {
  CheckinRespostaContract,
  IntegrationEnvelope,
  IntegrationIngestResult,
  PesquisaSaudeContract,
  RastreioContract,
  VinculoRevogadoContract,
  VSinalRisco,
  VSmhat2Resposta,
} from './integration.types';

const ingestLog: IntegrationEnvelope<unknown>[] = [];

export function getIngestLog(): readonly IntegrationEnvelope<unknown>[] {
  return ingestLog;
}

export function clearIngestLog(): void {
  ingestLog.length = 0;
}

function pushLog<T>(
  eventType: IntegrationEnvelope<T>['eventType'],
  flowId: IntegrationEnvelope<T>['flowId'],
  payload: T,
): IntegrationEnvelope<T> {
  const envelope: IntegrationEnvelope<T> = {
    eventType,
    flowId,
    occurredAt: new Date().toISOString(),
    correlationId: correlationId(flowId),
    payload,
  };
  ingestLog.unshift(envelope);
  return envelope;
}

/** SMHAT2: conclusão / item9 → alerta vermelho (sem valor do item 9). */
export function ingestSmhatResposta(row: VSmhat2Resposta): IntegrationIngestResult {
  pushLog(row.flagItem9 ? 'smhat.item9_positivo' : 'smhat.concluida', 'smhat2_clube', {
    janelaId: row.janelaId,
    participanteId: row.participanteId,
    instrumento: row.instrumento,
    escore: row.escore,
    flagItem9: row.flagItem9,
  });

  if (row.flagItem9) {
    return {
      ok: true,
      flowId: 'smhat2_clube',
      message:
        'Mock: smhat.item9_positivo → alerta vermelho (origem smhat_item9). Companion: envelope + phq9_seguranca ainda bloqueados.',
      createdAlertaId: `alerta-item9-${row.janelaId}`,
      includesConversationContent: false,
    };
  }

  return {
    ok: true,
    flowId: 'smhat2_clube',
    message: `Mock: smhat.concluida (${row.instrumento}). ${COMPANION_BLOCKER_PREFIX}`,
    includesConversationContent: false,
  };
}

/** Pesquisa de saúde instituição → âmbar se PHQ-2/GAD-2 positivos. */
export function ingestPesquisaSaude(row: PesquisaSaudeContract): IntegrationIngestResult {
  pushLog('pesquisa_saude.concluida', 'pesquisa_saude_instituicao', row);
  const criaAmbar = row.phq2Positivo || row.gad2Positivo;
  return {
    ok: true,
    flowId: 'pesquisa_saude_instituicao',
    message: criaAmbar
      ? 'Mock: pesquisa_saude.concluida + alerta âmbar (SLA 7d). Aguardando trigger Companion.'
      : 'Mock: pesquisa_saude.concluida sem corte. Aguardando trigger Companion.',
    createdAlertaId: criaAmbar ? `alerta-ambar-ps-${row.id}` : undefined,
    includesConversationContent: false,
  };
}

/** Risco no chat — nunca inclui texto da conversa. */
export function ingestSinalRisco(sinal: VSinalRisco): IntegrationIngestResult {
  if (sinal.nivel === 'atencao') {
    return {
      ok: true,
      flowId: 'risco_chat',
      message: 'Nível atenção não cria alerta casadobud (Contrato).',
      includesConversationContent: false,
    };
  }

  pushLog('risco.detectado', 'risco_chat', {
    deteccaoId: sinal.deteccaoId,
    participanteId: sinal.participanteId,
    nivel: sinal.nivel,
    categoria: sinal.categoria,
    urgente: sinal.urgente,
    origem: sinal.origem,
    deteccoes: sinal.deteccoes,
    // propositalmente sem campo de conteúdo
  });

  return {
    ok: true,
    flowId: 'risco_chat',
    message:
      'Mock: risco.detectado → alerta vermelho sem conteúdo. Companion: classificador + card ajuda bloqueados.',
    createdAlertaId: `alerta-risco-${sinal.deteccaoId}`,
    includesConversationContent: false,
  };
}

export function ingestCheckinResposta(row: CheckinRespostaContract): IntegrationIngestResult {
  pushLog('checkin.respondido', 'checkin_prescrito', row);
  return {
    ok: true,
    flowId: 'checkin_prescrito',
    message: row.geraAzul
      ? 'Mock: checkin.respondido + alerta azul (z ≤ −1,5 × 5). Companion: card Atividades bloqueado.'
      : 'Mock: checkin.respondido (z recalculado). Companion: app_checkin_responder bloqueado.',
    createdAlertaId: row.geraAzul ? `alerta-azul-${row.prescritoId}-${row.dia}` : undefined,
    includesConversationContent: false,
  };
}

export function ingestRastreioUpdate(row: RastreioContract): IntegrationIngestResult {
  const eventType =
    row.status === 'recusado' ? 'rastreio.recusado' : ('rastreio.respondido' as const);
  pushLog(eventType, 'rastreio_gatilho', row);
  const criaAmbar = row.status === 'concluido' && row.positivo === true;
  return {
    ok: true,
    flowId: 'rastreio_gatilho',
    message: criaAmbar
      ? 'Mock: rastreio positivo → âmbar 72h. Companion: envelope Opcional bloqueado.'
      : `Mock: ${eventType}. Companion: app_rastreio_* bloqueado.`,
    createdAlertaId: criaAmbar ? `alerta-ambar-rast-${row.id}` : undefined,
    includesConversationContent: false,
  };
}

export function ingestVinculoRevogado(row: VinculoRevogadoContract): IntegrationIngestResult {
  pushLog('vinculo.revogado', 'desvinculo_revogacao', row);
  return {
    ok: true,
    flowId: 'desvinculo_revogacao',
    message:
      'Mock: vinculo.revogado — remove das listas, histórico com aviso, coleta sobe para apagar em 30d. Companion: Sair da instituição bloqueado.',
    includesConversationContent: false,
  };
}

/** Outbound mock: prescrição / rastreio / janela → envelope no app (ainda não enviado). */
export function enqueueOutboundPedido(
  kind: 'checkin.prescrito' | 'rastreio.disparado' | 'smhat.janela_aberta',
  payload: Record<string, unknown>,
): IntegrationIngestResult {
  const flowId =
    kind === 'checkin.prescrito'
      ? 'checkin_prescrito'
      : kind === 'rastreio.disparado'
        ? 'rastreio_gatilho'
        : 'smhat2_clube';

  pushLog(kind, flowId, payload);

  return {
    ok: true,
    flowId,
    message: `Mock outbox ${kind} enfileirado. ${COMPANION_BLOCKER_PREFIX} app_pedidos_pendentes não consome ainda.`,
    includesConversationContent: false,
  };
}
