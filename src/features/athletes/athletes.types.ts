import type { AlertaSeed, ParticipanteSeed } from '@/features/alerts/alerts.types';
import type { VinculoRevogadoContract } from '@/features/integration';

export type Passo3Desfecho = 'tratar_aqui' | 'rastrear_mais' | 'encaminhar';

export type Passo3Severidade = 'leve' | 'moderada' | 'grave';
export type Passo3Nivel = 'baixa' | 'media' | 'alta';
export type Passo3NaoResposta = 'sem_tratamento_previo' | 'resposta_parcial' | 'sem_resposta';

export interface Passo3Eixos {
  severidade: Passo3Severidade;
  complexidade: Passo3Nivel;
  incerteza: Passo3Nivel;
  naoResposta: Passo3NaoResposta;
}

export type Passo3EixoKey = keyof Passo3Eixos;

export interface Passo3Avaliacao {
  eixos: Passo3Eixos;
  desfecho: Passo3Desfecho;
}

export type IntervencaoTipo = 'presencial' | 'telefone' | 'mensagem' | 'nao_conseguiu';

export type IntervencaoDesfecho =
  'seguro_com_plano' | 'encaminhado' | 'acionado_emergencia' | 'sem_risco_atual';

export interface AthleteIntervention {
  id: string;
  tipo: IntervencaoTipo;
  /** ISO 8601 */
  quando: string;
  /** Registro auditado: nunca sai da casadobud (chat, modelo, integrações). */
  nota: string;
  desfecho: IntervencaoDesfecho;
  alertaFechado: Pick<AlertaSeed, 'id' | 'nivel'> | null;
  passo3: Passo3Avaliacao | null;
}

export interface RegisterInterventionInput {
  participanteId: string;
  tipo: IntervencaoTipo;
  quando: string;
  nota: string;
  desfecho: IntervencaoDesfecho;
  fecharAlertaId: string | null;
  passo3: Passo3Avaliacao | null;
}

export interface AthleteTimelinePoint {
  id: string;
  label: string;
  phq9: number;
  gad7: number;
}

export interface AthleteRadarPoint {
  dominio: string;
  /** % do corte, última janela */
  atual: number;
  /** % do corte, janela anterior */
  anterior: number;
}

export interface AthleteBaseline {
  ready: boolean;
  checkinsCount: number;
  /** Dias seguidos abaixo da banda ±1 DP (0 quando dentro do habitual). */
  diasAbaixo: number;
  /** Composto diário 5–35, do mais antigo ao mais recente. */
  serie: number[];
  /** Rótulo do primeiro dia da série (ex.: "21 set"). */
  inicioLabel: string;
  /** Flag explícita de contexto pós-lesão (não inferir do mês "ago"). */
  injuryFlag?: boolean;
}

export interface AthletePrescricao {
  cadencia: string;
  diasRestantes: number;
  adesaoPct: number;
}

export interface AthleteCheckinItemSeries {
  id: string;
  label: string;
  valores: number[];
}

export interface AthleteCheckinSeries {
  id: string;
  nome: string;
  status: 'ativo' | 'encerrado';
  respondidos: number;
  total: number;
  itens: AthleteCheckinItemSeries[];
  /** Rótulos dos dias respondidos (mesmo tamanho dos valores). */
  dias: string[];
}

export interface AthleteClinicalSnapshot {
  participante: ParticipanteSeed;
  alertasAbertos: AlertaSeed[];
  prescricao: AthletePrescricao | null;
  linhaTempo: AthleteTimelinePoint[];
  radar: AthleteRadarPoint[];
  baseline: AthleteBaseline;
  checkins: AthleteCheckinSeries[];
  intervencoes: AthleteIntervention[];
  vinculoRevogadoEm: string | null;
  vinculoRevogado: VinculoRevogadoContract | null;
}
