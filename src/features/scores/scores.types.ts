import type { AlertNivel } from '@/features/charts/charts.types';

import type { SmhatInstrumento } from './scores.constants';

export type AlertaEstadoAberto =
  | 'aberto'
  | 'notificado'
  | 'reconhecido'
  | 'escalado'
  | 'contato_registrado';

export type AlertaEstadoFechado = 'encerrado' | 'falso_positivo';

export type AlertaEstado = AlertaEstadoAberto | AlertaEstadoFechado;

export type AlertaOrigemTipo =
  | 'risco_chat'
  | 'smhat_item9'
  | 'smhat_corte'
  | 'saude_corte'
  | 'checkin_tendencia'
  | 'smhat_vencida'
  | 'saude_vencida';

export interface SmhatEscoreResult {
  instrumento: SmhatInstrumento;
  escore: number | null;
  banda: string | null;
  flagPositivo: boolean | null;
  corte: number;
  calculoVersao: string;
}

export interface CheckinBaselineResult {
  suficiente: boolean;
  media: number | null;
  dp: number | null;
  z: number | null;
  respostasConsecutivasAbaixo: number;
  geraAzul: boolean;
  calculoVersao: string;
}

export interface AlertaDetectInput {
  participanteId: string;
  nivel: Exclude<AlertNivel, 'vermelho_urgente'>;
  origemTipo: AlertaOrigemTipo;
  origemId: string;
  motivo: Record<string, unknown>;
  agora?: Date;
}

export interface AlertaSnapshot {
  id: string;
  participanteId: string;
  nivel: Exclude<AlertNivel, 'vermelho_urgente'>;
  origemTipo: AlertaOrigemTipo;
  estado: AlertaEstado;
  deteccoes: number;
  motivo: Record<string, unknown>;
  reabertoDe: string | null;
  reaberturaN: number;
  carenciaAte: string | null;
  ultimaDeteccaoEm: string;
  encerradoEm: string | null;
}

export interface AlertaDetectResult {
  alertaId: string | null;
  acao: 'idempotente' | 'bump' | 'criado' | 'reaberto' | 'carencia' | 'noop';
  alerta: AlertaSnapshot | null;
}

export interface EncerramentoAnterior {
  dataLabel: string;
  forma: string;
}

export interface AlertaWhyPopover {
  motivoTexto: string;
  encerramentoAnterior: EncerramentoAnterior | null;
}
