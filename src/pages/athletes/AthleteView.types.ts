import type { Passo3Desfecho, Passo3Eixos } from '@/features/athletes/athletes.types';

export interface AthleteViewLocationState {
  origem?: 'fila' | 'grafico' | 'chat' | 'elenco';
  alertaId?: string;
}

export interface Passo3Draft {
  eixos: Passo3Eixos;
  desfecho: Passo3Desfecho | null;
  notaClinica: string;
}

export type { Passo3Desfecho, Passo3Eixos };
