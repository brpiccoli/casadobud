import type { AlertNivel } from '@/features/charts/charts.types';

export type { AlertNivel };

export interface AlertaSeed {
  id: string;
  participanteId: string;
  nome: string;
  categoria: string;
  nivel: AlertNivel;
  /** Origem sem conteúdo clínico bruto (nunca item 9 numérico). */
  origemLabel: string;
  slaLabel: string;
  aberto: boolean;
  /** Preenchido quando a pessoa já saiu do vínculo; fila mostra selo e ações limitadas. */
  vinculoRevogadoEm?: string | null;
  reaberturaN?: number;
  deteccoes?: number;
  motivoTexto?: string;
  encerramentoAnterior?: { dataLabel: string; forma: string } | null;
}

export interface ParticipanteSeed {
  id: string;
  nome: string;
  nomeCurto: string;
  categoria: 'Sub-17' | 'Sub-20';
  posicao?: string;
  checkinsCount: number;
  prescricaoAtiva: boolean;
}

/** Atleta pendente da janela ativa (Compliance + painel Pesquisas vencidas). */
export interface OverdueSurveyAthlete {
  id: string;
  participanteId: string;
  janelaId: string;
  nome: string;
  iniciais: string;
  categoria: string;
  atrasoDias: number;
  atrasoLabel: string;
}

export interface OverdueSurveysSnapshot {
  janelaId: string;
  janelaNome: string;
  title: string;
  subtitle: string;
  fechaEmDias: number;
  athletes: OverdueSurveyAthlete[];
}

export type SurveyReminderFailure = 'app_offline' | 'already_today';

export interface SurveyReminderResult {
  ok: boolean;
  reason?: SurveyReminderFailure;
}

export interface AlertaEventoMock {
  tipo: 'lembrete_enviado';
  participanteId: string;
  janelaId: string;
  em: string;
}
