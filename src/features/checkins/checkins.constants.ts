import type {
  CheckinCadencia,
  CheckinCategoria,
  CheckinContexto,
  CheckinDuracao,
  CheckinLembrete,
  CheckinModelo,
} from './checkins.types';

export const HOOPER_MODELO_ID = 'hooper';

export const HOOPER_MODELO: CheckinModelo = {
  id: HOOPER_MODELO_ID,
  tipo: 'padrao',
  nome: 'Check-in de bem-estar',
  itens: [
    { id: 'sono', label: 'Sono' },
    { id: 'fadiga', label: 'Fadiga' },
    { id: 'dor', label: 'Dor' },
    { id: 'estresse', label: 'Estresse' },
    { id: 'humor', label: 'Humor' },
  ],
};

export const CHECKIN_SCALE_MIN = 1;
export const CHECKIN_SCALE_MAX = 7;
export const CHECKIN_SCALE_LABEL = 'escala 1–7';

/** Servidor (Fluxo 3): linha de base de 21 dias com mínimo de 10 respostas; azul com z ≤ −1,5 em 5 respostas seguidas. */
export const BASELINE_DIAS = 21;
export const BASELINE_MIN_RESPOSTAS = 10;
export const Z_AZUL = -1.5;
export const AZUL_RESPOSTAS_SEGUIDAS = 5;
export const AZUL_SLA_DIAS = 7;

export const CUSTOM_MODELO_MAX_ITEMS = 7;
export const CUSTOM_MODELO_INITIAL_ITEMS = 3;
export const CUSTOM_MODELO_NAME_MAX_LENGTH = 40;
export const CUSTOM_ITEM_MAX_LENGTH = 50;
export const CONTEXTO_OUTRO_MAX_LENGTH = 60;

/** Estimativa do tempo de resposta: 45 s para 5 itens, em passos de 5 s. */
export const SECONDS_PER_ITEM = 9;

export const CADENCIA_OPTIONS: ReadonlyArray<{ id: CheckinCadencia; label: string }> = [
  { id: 'diario', label: 'Diário' },
  { id: '3x_semana', label: '3× por semana' },
  { id: 'semanal', label: 'Semanal' },
];

export const CADENCIA_SHORT_LABELS: Record<CheckinCadencia, string> = {
  diario: 'diário',
  '3x_semana': '3× por semana',
  semanal: 'semanal',
};

/** 1 = segunda … 7 = domingo. Contrato §7. */
export const CADENCIA_DIAS_SEMANA: Record<CheckinCadencia, number[]> = {
  diario: [1, 2, 3, 4, 5, 6, 7],
  '3x_semana': [1, 3, 5],
  semanal: [1],
};

export const DURACAO_OPTIONS: ReadonlyArray<{ id: CheckinDuracao; label: string }> = [
  { id: 2, label: '2' },
  { id: 4, label: '4' },
  { id: 8, label: '8 semanas' },
];

export const CONTEXTO_OPTIONS: ReadonlyArray<{ id: CheckinContexto; label: string }> = [
  { id: 'pos_lesao', label: 'Pós-lesão' },
  { id: 'viagem', label: 'Viagem' },
  { id: 'pre_competicao', label: 'Pré-competição' },
  { id: 'outro', label: 'Outro' },
];

export const CATEGORIA_LABELS: Record<CheckinCategoria, string> = {
  'Sub-17': 'Elenco Sub-17',
  'Sub-20': 'Elenco Sub-20',
};

export const CATEGORIAS: readonly CheckinCategoria[] = ['Sub-17', 'Sub-20'];

/** Padrão sugerido (Ajustes #24): 09h00, a cada 4 h, no máximo 3 por dia. */
export const LEMBRETE_PADRAO: CheckinLembrete = {
  horario: '09:00',
  repetirACadaH: 4,
  maxPorDia: 3,
};

export const LEMBRETE_HORARIOS: readonly string[] = Array.from(
  { length: 16 },
  (_, index) => `${String(index + 6).padStart(2, '0')}:00`,
);
export const LEMBRETE_REPETIR_OPTIONS: readonly number[] = [2, 3, 4, 6];
export const LEMBRETE_MAX_OPTIONS: readonly number[] = [1, 2, 3, 4, 5];

export const LEMBRETE_HINT = 'Para quando o atleta preenche o check-in do dia';
export const PUSH_TEXTO = 'Seu check-in de hoje está esperando';

export const START_DEFAULT_TIME = '09:00';
export const START_DATE_OPTIONS_COUNT = 7;

export const PRESCRIBE_SUBTITLE =
  'Só você vê as respostas · a nova prescrição substitui a anterior';

export const CHECKIN_PRESETS = [
  { id: 'evolucao_checkin_atleta', label: 'Evolução do check-in · por atleta' },
  { id: 'evolucao_checkin_grupo', label: 'Evolução do check-in · por grupo' },
] as const;
