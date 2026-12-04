import type {
  IntervencaoDesfecho,
  IntervencaoTipo,
  Passo3Desfecho,
  Passo3EixoKey,
  Passo3Eixos,
} from './athletes.types';

export const MAX_INTERVENTION_NOTE_LENGTH = 500;

export const INTERVENTION_TYPE_OPTIONS: Array<{ id: IntervencaoTipo; label: string }> = [
  { id: 'presencial', label: 'Presencial' },
  { id: 'telefone', label: 'Telefone' },
  { id: 'mensagem', label: 'Mensagem' },
  { id: 'nao_conseguiu', label: 'Não consegui contato' },
];

export const INTERVENTION_TYPE_SHORT_LABELS: Record<IntervencaoTipo, string> = {
  presencial: 'Presencial',
  telefone: 'Telefone',
  mensagem: 'Mensagem',
  nao_conseguiu: 'Sem contato',
};

export const INTERVENTION_OUTCOME_OPTIONS: Array<{ id: IntervencaoDesfecho; label: string }> = [
  { id: 'seguro_com_plano', label: 'Seguro com plano' },
  { id: 'encaminhado', label: 'Encaminhado' },
  { id: 'acionado_emergencia', label: 'Acionado emergência' },
  { id: 'sem_risco_atual', label: 'Sem risco atual' },
];

export const INTERVENTION_OUTCOME_SUMMARY: Record<IntervencaoDesfecho, string> = {
  seguro_com_plano: 'seguro com plano',
  encaminhado: 'encaminhado ao médico do clube',
  acionado_emergencia: 'emergência acionada',
  sem_risco_atual: 'sem risco atual',
};

export const PASSO3_OUTCOME_OPTIONS: Array<{ id: Passo3Desfecho; label: string }> = [
  { id: 'tratar_aqui', label: 'Tratar aqui' },
  { id: 'rastrear_mais', label: 'Rastrear mais' },
  { id: 'encaminhar', label: 'Encaminhar' },
];

export const PASSO3_AXES: Array<{
  key: Passo3EixoKey;
  label: string;
  options: Array<{ id: Passo3Eixos[Passo3EixoKey]; label: string }>;
}> = [
  {
    key: 'severidade',
    label: 'Severidade',
    options: [
      { id: 'leve', label: 'Leve' },
      { id: 'moderada', label: 'Moderada' },
      { id: 'grave', label: 'Grave' },
    ],
  },
  {
    key: 'complexidade',
    label: 'Complexidade',
    options: [
      { id: 'baixa', label: 'Baixa' },
      { id: 'media', label: 'Média' },
      { id: 'alta', label: 'Alta' },
    ],
  },
  {
    key: 'incerteza',
    label: 'Incerteza diagnóstica',
    options: [
      { id: 'baixa', label: 'Baixa' },
      { id: 'media', label: 'Média' },
      { id: 'alta', label: 'Alta' },
    ],
  },
  {
    key: 'naoResposta',
    label: 'Não-resposta',
    options: [
      { id: 'sem_tratamento_previo', label: 'Sem tratamento prévio' },
      { id: 'resposta_parcial', label: 'Resposta parcial' },
      { id: 'sem_resposta', label: 'Sem resposta ao tratamento' },
    ],
  },
];

export const ALERT_LEVEL_LABELS: Record<string, string> = {
  vermelho_urgente: 'vermelho',
  vermelho: 'vermelho',
  ambar: 'âmbar',
  azul: 'azul',
  cinza: 'cinza',
};

export const BASELINE_MIN_CHECKINS = 10;
export const BASELINE_WINDOW_DAYS = 21;

/** Bandas oficiais de severidade do PHQ-9 (0–27). */
export const PHQ9_SEVERITY_BANDS: Array<{
  from: number;
  to: number;
  tone: 'low' | 'mild' | 'mid' | 'high' | 'severe';
}> = [
  { from: 0, to: 5, tone: 'low' },
  { from: 5, to: 10, tone: 'mild' },
  { from: 10, to: 15, tone: 'mid' },
  { from: 15, to: 20, tone: 'high' },
  { from: 20, to: 27, tone: 'severe' },
];

export const CHECKIN_FOOTER_COPY =
  'Cada check-in prescrito fica salvo e vira fonte no Novo gráfico';
export const INTERVENTIONS_FOOTER_COPY =
  'Vermelho e âmbar reabrem na hora. Azul precisa de nova sequência de 5 respostas; após falso positivo, 14 dias de carência. Cinza reabre na próxima janela vencida. Um alerta encerrado nunca silencia o atleta.';
export const INTERVENTIONS_EMPTY_COPY = 'Nenhum alerta ou intervenção ainda.';
export const INTERVENTIONS_CARD_TITLE = 'Alertas e intervenções';
