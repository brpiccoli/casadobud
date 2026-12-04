import type {
  BudCategory,
  BudCategoryLegacy,
  BudMetric,
  BudToolName,
  GraphGrouping,
  GraphType,
  PeriodDays,
} from './bud.types';

export const BUD_METRICS: readonly BudMetric[] = [
  'check_ins',
  'sono',
  'humor',
  'engajamento',
  'ritmo',
  'escore_instrumento',
  'flag_positivo',
  'pct_janela_concluida',
  'dias_atraso',
  'adesao_pesquisa',
  'item_bemestar',
  'composto_bemestar',
  'adesao_checkin',
  'phq4_faixa',
  'qv_dimensao',
  'eq_vas_mediana',
  'wpai_mediana',
];

export const BUD_CATEGORIES: readonly BudCategoryLegacy[] = ['sub_15', 'sub_17', 'elenco_todo'];

export const SQUAD_CATEGORIES: readonly Exclude<BudCategoryLegacy, 'elenco_todo'>[] = [
  'sub_15',
  'sub_17',
];

/** Uuids estáveis de placeholder ↔ catálogo 2.1 / suíte. */
export const CATEGORY_RUNTIME_IDS: Record<BudCategoryLegacy, string> = {
  sub_15: '22222222-2222-4222-8222-000000000015',
  sub_17: '22222222-2222-4222-8222-000000000017',
  elenco_todo: '22222222-2222-4222-8222-000000000000',
};

export const CATEGORY_ID_TO_LEGACY: Record<string, BudCategoryLegacy> = {
  [CATEGORY_RUNTIME_IDS.sub_15]: 'sub_15',
  [CATEGORY_RUNTIME_IDS.sub_17]: 'sub_17',
  [CATEGORY_RUNTIME_IDS.elenco_todo]: 'elenco_todo',
};

const CATEGORY_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isCategoryUuid(value: string): boolean {
  return CATEGORY_UUID_PATTERN.test(value);
}

export function isLegacyCategory(value: string): value is BudCategoryLegacy {
  return (BUD_CATEGORIES as readonly string[]).includes(value);
}

export function isWholeSquadCategory(value: string): boolean {
  return value === 'elenco_todo' || value === CATEGORY_RUNTIME_IDS.elenco_todo;
}

export function toRuntimeCategoryId(category: string): string {
  if (isLegacyCategory(category)) return CATEGORY_RUNTIME_IDS[category];
  return category;
}

export function toLegacyCategory(category: string): BudCategoryLegacy | null {
  if (isLegacyCategory(category)) return category;
  return CATEGORY_ID_TO_LEGACY[category] ?? null;
}

export function expandAllowedCategories(allowed: readonly string[]): Set<string> {
  const expanded = new Set<string>();
  for (const item of allowed) {
    expanded.add(item);
    if (isLegacyCategory(item)) expanded.add(CATEGORY_RUNTIME_IDS[item]);
    const legacy = CATEGORY_ID_TO_LEGACY[item];
    if (legacy) expanded.add(legacy);
  }
  return expanded;
}

export const GRAPH_TYPES: readonly GraphType[] = ['linha', 'barras', 'donut', 'area', 'kpi'];

export const GRAPH_GROUPINGS: readonly GraphGrouping[] = [
  'dia_semana',
  'data',
  'atleta',
  'grupo',
  'janela',
  'dominio',
  'faixa',
];

export const PERIOD_DAYS_OPTIONS: readonly PeriodDays[] = [7, 30, 90];

/** Tools do executor local (voz/localBrain). Ações clínicas e canônicas entram via toolMap. */
export const BUD_TOOL_NAMES: readonly BudToolName[] = [
  'consultar_metricas',
  'criar_grafico',
  'ajustar_grafico',
  'salvar_grafico',
  'descartar_grafico',
  'abrir_no_builder',
  'confirmar_por_voz',
];

export type MetricUnit = 'contagem' | 'horas' | 'escala' | 'percentual' | 'indice';

export interface MetricDefinition {
  label: string;
  plural: boolean;
  unit: MetricUnit;
  /** Rótulo do eixo vertical (Figma v2 209:906). */
  axisLabel: string;
  donutMax: number;
  plainLanguage: string;
  confirmed: boolean;
}

export const METRIC_DEFINITIONS: Record<BudMetric, MetricDefinition> = {
  check_ins: {
    label: 'Check-ins',
    plural: true,
    unit: 'contagem',
    axisLabel: 'Check-ins',
    donutMax: 100,
    plainLanguage: 'contando quantos check-ins o time fez',
    confirmed: true,
  },
  sono: {
    label: 'Sono',
    plural: false,
    unit: 'escala',
    axisLabel: 'Sono (1–7)',
    donutMax: 7,
    plainLanguage: 'vendo como o time disse que dormiu',
    confirmed: false,
  },
  humor: {
    label: 'Humor',
    plural: false,
    unit: 'escala',
    axisLabel: 'Humor (1–7)',
    donutMax: 7,
    plainLanguage: 'vendo como o time disse que estava se sentindo',
    confirmed: false,
  },
  engajamento: {
    label: 'Engajamento',
    plural: false,
    unit: 'percentual',
    axisLabel: 'Engajamento (%)',
    donutMax: 100,
    plainLanguage: 'medindo quanto o time usou o companion',
    confirmed: false,
  },
  ritmo: {
    label: 'Ritmo',
    plural: false,
    unit: 'indice',
    axisLabel: 'Ritmo',
    donutMax: 100,
    plainLanguage: 'acompanhando o ritmo do time',
    confirmed: false,
  },
  escore_instrumento: {
    label: 'Escore',
    plural: false,
    unit: 'indice',
    axisLabel: 'Escore',
    donutMax: 27,
    plainLanguage: 'vendo o escore de triagem de um instrumento',
    confirmed: true,
  },
  flag_positivo: {
    label: 'Acima do corte',
    plural: true,
    unit: 'contagem',
    axisLabel: 'Acima do corte',
    donutMax: 100,
    plainLanguage: 'contando quem ficou acima do corte',
    confirmed: true,
  },
  pct_janela_concluida: {
    label: 'Pesquisa concluída',
    plural: false,
    unit: 'percentual',
    axisLabel: 'Concluída (%)',
    donutMax: 100,
    plainLanguage: 'medindo a conclusão da pesquisa',
    confirmed: true,
  },
  dias_atraso: {
    label: 'Dias de atraso',
    plural: true,
    unit: 'contagem',
    axisLabel: 'Dias',
    donutMax: 60,
    plainLanguage: 'vendo há quantos dias a pesquisa está em atraso',
    confirmed: true,
  },
  adesao_pesquisa: {
    label: 'Adesão à pesquisa',
    plural: false,
    unit: 'percentual',
    axisLabel: 'Adesão (%)',
    donutMax: 100,
    plainLanguage: 'medindo a adesão à pesquisa',
    confirmed: true,
  },
  item_bemestar: {
    label: 'Item do check-in',
    plural: false,
    unit: 'escala',
    axisLabel: 'Item (1–7)',
    donutMax: 7,
    plainLanguage: 'vendo um item do check-in de 1 a 7',
    confirmed: true,
  },
  composto_bemestar: {
    label: 'Composto de bem-estar',
    plural: false,
    unit: 'indice',
    axisLabel: 'Composto (5–35)',
    donutMax: 35,
    plainLanguage: 'vendo o composto do check-in',
    confirmed: true,
  },
  adesao_checkin: {
    label: 'Adesão ao check-in',
    plural: false,
    unit: 'percentual',
    axisLabel: 'Adesão (%)',
    donutMax: 100,
    plainLanguage: 'medindo a adesão ao check-in',
    confirmed: true,
  },
  phq4_faixa: {
    label: 'PHQ-4',
    plural: false,
    unit: 'percentual',
    axisLabel: 'PHQ-4 (%)',
    donutMax: 100,
    plainLanguage: 'vendo a distribuição do PHQ-4',
    confirmed: true,
  },
  qv_dimensao: {
    label: 'Qualidade de vida',
    plural: false,
    unit: 'percentual',
    axisLabel: 'QV (%)',
    donutMax: 100,
    plainLanguage: 'vendo problemas por dimensão de qualidade de vida',
    confirmed: true,
  },
  eq_vas_mediana: {
    label: 'Régua de saúde',
    plural: false,
    unit: 'indice',
    axisLabel: 'Régua (0–100)',
    donutMax: 100,
    plainLanguage: 'vendo a mediana da régua de saúde',
    confirmed: true,
  },
  wpai_mediana: {
    label: 'Impacto no trabalho',
    plural: false,
    unit: 'percentual',
    axisLabel: 'Impacto (%)',
    donutMax: 100,
    plainLanguage: 'vendo a mediana do prejuízo no trabalho',
    confirmed: true,
  },
};

export const CATEGORY_LABELS: Record<BudCategoryLegacy, string> = {
  sub_15: 'Sub-15',
  sub_17: 'Sub-17',
  elenco_todo: 'Todo o elenco',
};

export function categoryLabel(category: string): string {
  const legacy = toLegacyCategory(category);
  if (legacy) return CATEGORY_LABELS[legacy];
  return category;
}

export function formatCategoriaPermitida(category: string): string {
  return `${categoryLabel(category)}: ${toRuntimeCategoryId(category)}`;
}

export const GRAPH_TYPE_LABELS: Record<GraphType, string> = {
  linha: 'Linha',
  barras: 'Barras',
  donut: 'Donut',
  area: 'Área',
  kpi: 'Indicador (KPI)',
};

export const GRAPH_TYPE_SHORT_LABELS: Record<GraphType, string> = {
  linha: 'linha',
  barras: 'barras',
  donut: 'donut',
  area: 'área',
  kpi: 'KPI',
};

export const GROUPING_LABELS: Record<GraphGrouping, string> = {
  dia_semana: 'por dia',
  data: 'por data',
  atleta: 'por atleta',
  grupo: 'por grupo',
  janela: 'por pesquisa',
  dominio: 'por domínio',
  faixa: 'por faixa',
};

export const GROUPING_PLAIN_LANGUAGE: Record<GraphGrouping, string> = {
  dia_semana: 'em cada dia da semana',
  data: 'em cada data',
  atleta: 'por atleta',
  grupo: 'em cada grupo',
  janela: 'em cada pesquisa',
  dominio: 'em cada domínio',
  faixa: 'em cada faixa',
};

export const METRIC_SUBJECTS: Record<BudMetric, { text: string; plural: boolean }> = {
  check_ins: { text: 'os check-ins', plural: true },
  sono: { text: 'o sono', plural: false },
  humor: { text: 'o humor', plural: false },
  engajamento: { text: 'o engajamento', plural: false },
  ritmo: { text: 'o ritmo', plural: false },
  escore_instrumento: { text: 'o escore', plural: false },
  flag_positivo: { text: 'os positivos', plural: true },
  pct_janela_concluida: { text: 'a conclusão da pesquisa', plural: false },
  dias_atraso: { text: 'os dias de atraso', plural: true },
  adesao_pesquisa: { text: 'a adesão à pesquisa', plural: false },
  item_bemestar: { text: 'o item do check-in', plural: false },
  composto_bemestar: { text: 'o composto de bem-estar', plural: false },
  adesao_checkin: { text: 'a adesão ao check-in', plural: false },
  phq4_faixa: { text: 'o PHQ-4', plural: false },
  qv_dimensao: { text: 'a qualidade de vida', plural: false },
  eq_vas_mediana: { text: 'a régua de saúde', plural: false },
  wpai_mediana: { text: 'o impacto no trabalho', plural: false },
};

export const GROUPING_PHRASES: Record<GraphGrouping, string> = {
  dia_semana: 'dia a dia',
  data: 'data a data',
  atleta: 'atleta por atleta',
  grupo: 'por grupo',
  janela: 'pesquisa a pesquisa',
  dominio: 'domínio a domínio',
  faixa: 'faixa a faixa',
};

export const AXIS_LABEL_MAX_LENGTH = 40;

export const AXIS_TYPES: readonly GraphType[] = ['linha', 'barras', 'area'];

export const GROUPING_AXIS_LABELS: Record<Exclude<GraphGrouping, 'atleta' | 'grupo'>, string> = {
  dia_semana: 'Dia da semana',
  data: 'Data',
  janela: 'Pesquisa',
  dominio: 'Domínio',
  faixa: 'Faixa',
};

export const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

export const WEEKDAY_FULL_LABELS = [
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
  'domingo',
] as const;

export const METRIC_HISTORY_DAYS = 90;

export { BUD_DATA_MODE } from '@/features/dataMode/dataMode.constants';

export const PLACEHOLDER_ALLOWED_CATEGORIES: BudCategory[] = ['sub_15', 'sub_17', 'elenco_todo'];

export const PLACEHOLDER_CLUB_NAME = 'Juventus Mooca';

export const BUD_MAX_TOOL_ROUNDS = 4;

export const VOICE_AUTO_ADVANCE_MS = 3000;

export const CHAT_REDIRECT_DELAY_MS = 1400;

export const PLACEHOLDER_DATA_NOTICE = 'Dados ilustrativos';

export const PLACEHOLDER_PREVIEW_NOTICE = 'Pré-visualização com dados ilustrativos';
