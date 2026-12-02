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
