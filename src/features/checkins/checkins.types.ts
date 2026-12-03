import type { ParticipanteSeed } from '@/features/alerts/alerts.types';

export type CheckinCadencia = 'diario' | '3x_semana' | 'semanal';
export type CheckinContexto = 'pos_lesao' | 'viagem' | 'pre_competicao' | 'outro';
export type CheckinDuracao = 2 | 4 | 8;
export type CheckinCategoria = ParticipanteSeed['categoria'];

export type CheckinModeloTipo = 'padrao' | 'personalizado';

export interface CheckinModeloItem {
  id: string;
  label: string;
}

/** Espelha `checkin_modelo`. O modelo padrão é o Hooper; os demais são criados pelo psicólogo. */
export interface CheckinModelo {
  id: string;
  tipo: CheckinModeloTipo;
  nome: string;
  /** Escala fixa de 1 a 7 em todos os itens. */
  itens: CheckinModeloItem[];
}

export type CheckinAlvo =
  { tipo: 'categoria'; categoria: CheckinCategoria } | { tipo: 'atletas'; ids: string[] };

/** `checkin_prescrito.lembrete` (Fluxo 3). */
export interface CheckinLembrete {
  /** HH:mm */
  horario: string;
  repetirACadaH: number;
  maxPorDia: number;
}

export interface NovoCheckinModeloInput {
  nome: string;
  itens: string[];
}

export interface PrescribeCheckinInput {
  /** Modelo existente (ex.: Hooper). Ignorado quando `novoModelo` vem preenchido. */
  modeloId: string;
  novoModelo: NovoCheckinModeloInput | null;
  alvo: CheckinAlvo;
  /** ISO 8601 */
  inicio: string;
  cadencia: CheckinCadencia;
  duracaoSemanas: CheckinDuracao;
  contexto: CheckinContexto;
  contextoOutro: string;
  lembrete: CheckinLembrete;
}

export interface CheckinPrescrito {
  id: string;
  loteId: string;
  participanteId: string;
  modeloId: string;
  cadencia: CheckinCadencia;
  /** 1 = segunda … 7 = domingo */
  diasSemana: number[];
  duracaoSemanas: CheckinDuracao;
  contexto: CheckinContexto;
  contextoOutro: string | null;
  lembrete: CheckinLembrete;
  /** ISO 8601 */
  inicio: string;
  /** ISO 8601 */
  fim: string;
  estado: 'ativa' | 'encerrada' | 'cancelada';
}

export interface PrescribeCheckinResult {
  loteId: string;
  modelo: CheckinModelo;
  prescricoes: CheckinPrescrito[];
  /** Atletas que já tinham um check-in ativo (a prescrição anterior foi substituída). */
  substituidos: string[];
}

export type PrescribeCheckinError =
  | 'sem_destinatarios'
  | 'modelo_invalido'
  | 'itens_invalidos'
  | 'inicio_invalido'
  | 'contexto_outro_obrigatorio'
  | 'lembrete_invalido';

/** Espelha `checkin_resposta`: uma linha por item, nunca descartada. */
export interface CheckinResposta {
  prescricaoId: string;
  modeloId: string;
  participanteId: string;
  /** yyyy-mm-dd */
  data: string;
  itemId: string;
  valor: number;
}

export interface CheckinRegistrarRespostaInput {
  prescricaoId: string;
  data: string;
  valores: Record<string, number>;
}

/** Fonte "Check-in prescrito" do Novo gráfico e da tool `obter_serie`. */
export interface CheckinChartSource {
  modeloId: string;
  nome: string;
  tipo: CheckinModeloTipo;
  itens: CheckinModeloItem[];
  respostas: number;
  /** z e alerta azul só existem para o modelo padrão. */
  temZAzul: boolean;
}

/** `composto` ou o id de um item do modelo. */
export type CheckinSerieMedida = string;

export interface CheckinSerieQuery {
  modeloId: string;
  medida: CheckinSerieMedida;
  participanteIds: string[];
}

export interface CheckinSeriePoint {
  rotulo: string;
  /** yyyy-mm-dd */
  data: string;
  valor: number;
}

export interface CheckinSerie {
  modeloId: string;
  medida: CheckinSerieMedida;
  /** z do composto e azul só existem no modelo padrão (calculados no servidor). */
  temZAzul: boolean;
  /** Item: média bruta do dia. Composto: soma 5–35 no modelo padrão, média dos itens no modelo próprio. */
  pontos: CheckinSeriePoint[];
  /** z médio do composto por dia, só no modelo padrão e a partir da 10ª resposta. */
  zPontos: CheckinSeriePoint[];
}

export interface CheckinRespostaItemInput {
  itemId: string;
  valor: number;
}

/** Espelha `app_checkin_responder(prescricao_id, respostas[])`. */
export interface CheckinResponderInput {
  prescricaoId: string;
  /** yyyy-mm-dd no fuso da pessoa. Uma resposta por dia. */
  dia: string;
  respostas: CheckinRespostaItemInput[];
}

export type CheckinResponderErrorCode =
  'nao_encontrado' | 'fora_da_cadencia' | 'dia_invalido' | 'resposta_invalida' | 'ja_respondido';

export interface CheckinResponderResult {
  prescricaoId: string;
  participanteId: string;
  modeloId: string;
  dia: string;
  /** Só no modelo padrão. */
  composto: number | null;
  zComposto: number | null;
  diasConsecutivosAbaixo: number;
  geraAzul: boolean;
  alertaId: string | null;
}

/** Espelha uma linha de `app_pedidos_pendentes()` do tipo check-in. */
export interface CheckinPedidoPendente {
  prescricaoId: string;
  /** yyyy-mm-dd */
  dia: string;
  fim: string;
  modelo: { id: string; nome: string; itens: Array<{ id: string; rotulo: string; escala: 7 }> };
  lembrete: CheckinLembrete;
}

/** Uma resposta por dia do modelo padrão, com o que o servidor calculou. */
export interface CheckinDiaCalculado {
  prescricaoId: string;
  participanteId: string;
  data: string;
  composto: number;
  zComposto: number | null;
  diasConsecutivosAbaixo: number;
  geraAzul: boolean;
}
