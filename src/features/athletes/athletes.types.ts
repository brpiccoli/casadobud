import type { ParticipanteSeed } from '@/features/alerts/alerts.types';

export type Passo3Desfecho = 'tratar_aqui' | 'rastrear_mais' | 'encaminhar';

export interface Passo3Eixos {
  severidade: number;
  complexidade: number;
  incerteza: number;
  naoResposta: number;
}

export interface AthleteTimelinePoint {
  id: string;
  label: string;
  phq9: number;
  gad7: number;
  marco: string | null;
}

export interface AthleteRadarPoint {
  dominio: string;
  atual: number;
  anterior: number;
}

export interface AthleteBaseline {
  ready: boolean;
  checkinsCount: number;
  diasAbaixo: number;
  z: number;
  serie: number[];
}

export interface AthleteHistoricoItem {
  id: string;
  tipo: 'janela' | 'rastreio' | 'alerta' | 'passo3';
  titulo: string;
  detalhe: string;
  quando: string;
}

export interface AthletePrescricao {
  cadencia: string;
  diasRestantes: number;
  adesaoPct: number;
}

export interface AthletePasso3Registro {
  eixos: Passo3Eixos;
  desfecho: Passo3Desfecho;
  notaClinica: string;
  registradoEm: string;
}

export interface AthleteClinicalSnapshot {
  participante: ParticipanteSeed;
  alertasAbertos: number;
  prescricao: AthletePrescricao | null;
  linhaTempo: AthleteTimelinePoint[];
  radar: AthleteRadarPoint[];
  baseline: AthleteBaseline;
  historico: AthleteHistoricoItem[];
  passo3: AthletePasso3Registro | null;
}
