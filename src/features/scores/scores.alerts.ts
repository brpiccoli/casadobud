import { AZUL_CARENCIA_DIAS_APOS_FALSO_POSITIVO } from './scores.constants';
import type {
  AlertaDetectInput,
  AlertaDetectResult,
  AlertaSnapshot,
  AlertaWhyPopover,
  EncerramentoAnterior,
} from './scores.types';

const OPEN_STATES = new Set([
  'aberto',
  'notificado',
  'reconhecido',
  'escalado',
  'contato_registrado',
]);

export function buildDedupeChave(
  participanteId: string,
  nivel: string,
  origemTipo: string,
): string {
  return `${participanteId}:${nivel}:${origemTipo}`;
}

export function formatReabertoChip(reaberturaN: number): string | null {
  if (reaberturaN <= 0) return null;
  return `Reaberto · ${reaberturaN}ª vez`;
}

export function formatHeaderReabertoChip(
  nivel: string,
  reaberturaN: number,
): string | null {
  if (reaberturaN <= 0) return null;
  const label =
    nivel === 'vermelho' || nivel === 'vermelho_urgente'
      ? 'vermelho'
      : nivel === 'ambar'
        ? 'âmbar'
        : nivel;
  return `Alerta ${label} · reaberto`;
}

export function formatDeteccoesLabel(deteccoes: number): string | null {
  if (deteccoes <= 1) return null;
  return `${deteccoes} detecções`;
}

export function buildWhyPopover(
  motivoTexto: string,
  encerramento: EncerramentoAnterior | null,
): AlertaWhyPopover {
  return { motivoTexto, encerramentoAnterior: encerramento };
}

export function motivoTextoFromRecord(motivo: Record<string, unknown>): string {
  if (typeof motivo.texto === 'string' && motivo.texto.trim()) return motivo.texto;
  if (Array.isArray(motivo.instrumentos)) {
    return motivo.instrumentos
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const row = item as Record<string, unknown>;
        const instrumento = String(row.instrumento ?? '').toUpperCase();
        const escore = row.escore;
        const banda = String(row.banda ?? '').replaceAll('_', ' ');
        const corte = row.corte;
        if (!instrumento || escore == null || corte == null) return null;
        return `${instrumento} ${escore} · ${banda} · corte ${corte}`;
      })
      .filter(Boolean)
      .join(' · ');
  }
  return 'Detecção registrada';
}

/**
 * Motor de alerta em memória (§6.3) — espelha `fn_alerta_detectar`.
 * Mutates `store` (Map keyed by alerta id) and `origemIndex` for idempotency.
 */
export function detectarAlerta(
  store: Map<string, AlertaSnapshot>,
  origemIndex: Map<string, string>,
  input: AlertaDetectInput,
): AlertaDetectResult {
  const agora = input.agora ?? new Date();
  const origemKey = `${input.origemTipo}:${input.origemId}`;
  const existingOrigem = origemIndex.get(origemKey);
  if (existingOrigem) {
    return {
      alertaId: existingOrigem,
      acao: 'idempotente',
      alerta: store.get(existingOrigem) ?? null,
    };
  }

  const chave = buildDedupeChave(input.participanteId, input.nivel, input.origemTipo);
  const aberto = [...store.values()].find(
    (alerta) =>
      buildDedupeChave(alerta.participanteId, alerta.nivel, alerta.origemTipo) === chave &&
      OPEN_STATES.has(alerta.estado),
  );

  if (aberto) {
    const updated: AlertaSnapshot = {
      ...aberto,
      deteccoes: aberto.deteccoes + 1,
      motivo: input.motivo,
      ultimaDeteccaoEm: agora.toISOString(),
    };
    store.set(updated.id, updated);
    origemIndex.set(origemKey, updated.id);
    return { alertaId: updated.id, acao: 'bump', alerta: updated };
  }

  const fechados = [...store.values()]
    .filter(
      (alerta) =>
        buildDedupeChave(alerta.participanteId, alerta.nivel, alerta.origemTipo) === chave &&
        (alerta.estado === 'encerrado' || alerta.estado === 'falso_positivo'),
    )
    .sort((a, b) => (b.encerradoEm ?? '').localeCompare(a.encerradoEm ?? ''));

  const ultimoFechado = fechados[0] ?? null;

  if (
    ultimoFechado &&
    input.nivel === 'azul' &&
    ultimoFechado.estado === 'falso_positivo' &&
    ultimoFechado.carenciaAte &&
    agora.getTime() < new Date(ultimoFechado.carenciaAte).getTime()
  ) {
    return { alertaId: null, acao: 'carencia', alerta: null };
  }

  const reaberturaN = ultimoFechado ? ultimoFechado.reaberturaN + 1 : 0;
  const id = `alerta-${crypto.randomUUID()}`;
  const criado: AlertaSnapshot = {
    id,
    participanteId: input.participanteId,
    nivel: input.nivel,
    origemTipo: input.origemTipo,
    estado: 'aberto',
    deteccoes: 1,
    motivo: input.motivo,
    reabertoDe: ultimoFechado?.id ?? null,
    reaberturaN,
    carenciaAte: null,
    ultimaDeteccaoEm: agora.toISOString(),
    encerradoEm: null,
  };
  store.set(id, criado);
  origemIndex.set(origemKey, id);

  return {
    alertaId: id,
    acao: reaberturaN > 0 ? 'reaberto' : 'criado',
    alerta: criado,
  };
}

export function encerrarAlerta(
  store: Map<string, AlertaSnapshot>,
  alertaId: string,
  estado: 'encerrado' | 'falso_positivo',
  agora = new Date(),
): AlertaSnapshot | null {
  const atual = store.get(alertaId);
  if (!atual) return null;

  const carenciaAte =
    estado === 'falso_positivo' && atual.nivel === 'azul'
      ? new Date(
          agora.getTime() + AZUL_CARENCIA_DIAS_APOS_FALSO_POSITIVO * 24 * 60 * 60 * 1000,
        ).toISOString()
      : atual.carenciaAte;

  const next: AlertaSnapshot = {
    ...atual,
    estado,
    encerradoEm: agora.toISOString(),
    carenciaAte,
  };
  store.set(alertaId, next);
  return next;
}
