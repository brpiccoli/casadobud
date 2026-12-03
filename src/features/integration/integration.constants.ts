import type { IntegrationFlowId, IntegrationFlowStatus } from './integration.types';

/** Spec G5 — item 9 nunca como valor, gráfico, lista ou contagem. */
export const ITEM9_PROIBIDO = 'ITEM9_PROIBIDO' as const;

/** Spec G8 — sinal de risco sem conteúdo da conversa. */
export const SINAL_RISCO_SEM_CONTEUDO = 'SINAL_RISCO_SEM_CONTEUDO' as const;

export const K_ANONIMATO = 5;

/** Enquanto o app do Bud não estiver conectado, ações que dependem dele ficam desabilitadas. */
export const COMPANION_APP_CONNECTED = false;

export const COMPANION_UNAVAILABLE_HINT = 'Disponível quando o app estiver conectado.';

export const COMPANION_BLOCKER_PREFIX =
  'BLOQUEIO Companion Onda 5: card App v3 · Integração ainda não entregue no budmobile.';

/**
 * Pares casadobud ↔ Companion. Não implementar o lado app aqui.
 */
export const INTEGRATION_FLOW_STATUSES: Record<IntegrationFlowId, IntegrationFlowStatus> = {
  smhat2_clube: {
    flowId: 'smhat2_clube',
    label: 'SMHAT2 → trilha Clube',
    trilha: 'clube',
    state: 'awaiting_companion',
    lastInboundAt: null,
    lastOutboundAt: null,
    companionCard: 'App v3 · Integração · Clube · Pesquisa SMHAT2',
    casadobudNotes:
      'Elenco → enviar_smhat2 (lote) → outbox smhat.enviada; Pesquisas vencidas → smhat.lembrete (1/dia, chave smhat:{janela}:{participante}:{dia}); ingest item9→vermelho; v_smhat2_resposta sem valor do item 9.',
    blocker: `${COMPANION_BLOCKER_PREFIX} Envelope, phq9_seguranca, app_smhat_* e schedule-notifications no Companion.`,
  },
  pesquisa_saude_instituicao: {
    flowId: 'pesquisa_saude_instituicao',
    label: 'Pesquisa de saúde → Instituição',
    trilha: 'instituicao',
    state: 'awaiting_companion',
    lastInboundAt: null,
    lastOutboundAt: null,
    companionCard: 'App v3 · Integração · Envio da Pesquisa de saúde (Instituição)',
    casadobudNotes:
      'Contrato v_pesquisa_saude, ingest mock → âmbar/cinza; dashboard/participante leem sync mock.',
    blocker: `${COMPANION_BLOCKER_PREFIX} Trigger health_surveys → pesquisa_saude e agenda 30 dias no Companion.`,
  },
  risco_chat: {
    flowId: 'risco_chat',
    label: 'Risco no chat → alerta vermelho',
    trilha: 'comum',
    state: 'awaiting_companion',
    lastInboundAt: null,
    lastOutboundAt: null,
    companionCard: 'App v3 · Integração · Detecção de risco no chat e alerta',
    casadobudNotes:
      'Contrato v_sinal_risco sem conteúdo; ingest mock cria vermelho com origem chat_texto/chat_voz.',
    blocker: `${COMPANION_BLOCKER_PREFIX} Classificador risco-classificar + card_ajuda_risco no Companion.`,
  },
  checkin_prescrito: {
    flowId: 'checkin_prescrito',
    label: 'Check-in prescrito ida e volta',
    trilha: 'clube',
    state: 'awaiting_companion',
    lastInboundAt: null,
    lastOutboundAt: null,
    companionCard: 'App v3 · Integração · Clube · Check-in prescrito',
    casadobudNotes:
      'Outbox checkin.prescrito (modelo_id + lembrete) + ingest checkin.respondido (z/azul no padrão, média por item nos próprios). RPCs prescrever_checkin, app_pedidos_pendentes e app_checkin_responder na migration 20261203130000; simulador ida e volta nos testes.',
    blocker: `${COMPANION_BLOCKER_PREFIX} Card Atividades, chamada de app_checkin_responder e schedule-notifications (lembrete repetido) no Companion.`,
  },
  rastreio_gatilho: {
    flowId: 'rastreio_gatilho',
    label: 'Rastreios e gatilho (arquivado 03/12)',
    trilha: 'clube',
    state: 'blocked_companion',
    lastInboundAt: null,
    lastOutboundAt: null,
    companionCard: '— (card arquivado)',
    casadobudNotes:
      'Saiu do produto (#10): sem outbox rastreio.*, sem evento-gatilho, sem janela SMHAT por gatilho.',
    blocker: 'Arquivado 03/12 — não construir.',
  },
  uso_agregado: {
    flowId: 'uso_agregado',
    label: 'Uso agregado do app',
    trilha: 'comum',
    state: 'awaiting_companion',
    lastInboundAt: null,
    lastOutboundAt: null,
    companionCard: 'App v3 · Integração · Envio da Pesquisa de saúde e uso agregado',
    casadobudNotes:
      'Contratos uso_diario / v_atividade_evento sem texto livre; cards de uso leem mock até cron inst-uso-agregar.',
    blocker: `${COMPANION_BLOCKER_PREFIX} Job inst-uso-agregar e fontes de atividade no Companion.`,
  },
  desvinculo_revogacao: {
    flowId: 'desvinculo_revogacao',
    label: 'Desvínculo e revogação',
    trilha: 'comum',
    state: 'awaiting_companion',
    lastInboundAt: null,
    lastOutboundAt: null,
    companionCard: 'App v3 · Integração · Desvínculo e revogação',
    casadobudNotes:
      'Banner “Vínculo revogado”, pedidos cancelados, histórico só alertas/Passo 3; Bud Lab desvínculo fora de escopo.',
    blocker: `${COMPANION_BLOCKER_PREFIX} Sair da instituição + premium_institucional no Companion. Bud Lab desvínculo: decisão 15/11 fora de escopo.`,
  },
};

export const INTEGRATION_FLOW_ORDER: IntegrationFlowId[] = [
  'smhat2_clube',
  'pesquisa_saude_instituicao',
  'risco_chat',
  'checkin_prescrito',
  'rastreio_gatilho',
  'uso_agregado',
  'desvinculo_revogacao',
];
