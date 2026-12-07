import type {
  CardDensePeriod,
  ChartKind,
  ChartLayout,
  ChartOrigin,
  DashboardPeriod,
} from './charts.types';

export const CHART_ORIGIN_LABELS: Record<ChartOrigin, string> = {
  preset: 'Pré-definido',
  custom: 'Personalizado',
  padrao: 'Padrão',
};

export const CHART_ORIGIN_TAG_TONES: Record<ChartOrigin, 'neutral' | 'accent'> = {
  preset: 'neutral',
  custom: 'accent',
  padrao: 'neutral',
};

export const DASHBOARD_PERIOD_OPTIONS: { value: DashboardPeriod; label: string }[] = [
  { value: 'last7Days', label: 'Últimos 7 dias' },
  { value: 'last30Days', label: 'Últimos 30 dias' },
  { value: 'last90Days', label: 'Últimos 90 dias' },
  { value: 'season', label: 'Temporada / ciclo' },
  { value: 'custom', label: 'Intervalo personalizado' },
];

export const DEFAULT_DASHBOARD_PERIOD: DashboardPeriod = 'last30Days';

export const CATEGORY_FILTER_ALL_LABEL = 'Todas';
export const CATEGORY_FILTER_SCOPE_ALL = 'todos';
/** Cards de uso do app e adesão que não são recortados por grupo de atletas. */
export const PRESETS_WITHOUT_GROUP_FILTER: readonly string[] = [
  'uso_bud',
  'companion_ativo',
  'uso_atividades',
];
export const MAX_CUSTOM_RANGE_DAYS = 400;
export const DEFAULT_CUSTOM_RANGE_DAYS = 45;

export const CHART_CARD_STATUS_COPY: Record<
  Exclude<import('./charts.types').ChartCardStatus, 'ok'>,
  { title: string; description: string }
> = {
  SEM_DADOS: {
    title: 'Sem dados neste período',
    description: 'Quando houver respostas suficientes, o gráfico aparece aqui.',
  },
  N_INSUFICIENTE: {
    title: 'Amostra insuficiente',
    description: 'Precisamos de pelo menos 10 respostas para montar este gráfico.',
  },
  K_ANONIMATO: {
    title: 'Grupo pequeno demais para mostrar',
    description:
      'Precisamos de pelo menos 5 pessoas no recorte, para proteger o anonimato.',
  },
  TRILHA_INDISPONIVEL: {
    title: 'Indisponível para este tipo de instituição',
    description: 'Este gráfico não se aplica à sua instituição.',
  },
  ERRO: {
    title: 'Não consegui atualizar',
    description: 'Não deu para buscar os dados agora. Os outros gráficos seguem normalmente.',
  },
};

export const CHART_COLORS = {
  primary: 'var(--chart-1)',
  secondary: 'var(--chart-2)',
  tertiary: 'var(--chart-3)',
  muted: 'var(--chart-4)',
  track: 'var(--chart-5)',
  grid: 'var(--chart-grid)',
  axis: 'var(--foreground-subtle)',
  inactiveBar: 'var(--border-strong)',
} as const;

export const GRID_COLUMNS = 12;
export const GRID_ROW_HEIGHT = 157;
/** Spec: h 2–8 (KPI pode ser 1). */
export const GRID_MAX_HEIGHT = 8;

export const CHART_SIZE_BY_KIND: Record<ChartKind, Pick<ChartLayout, 'w' | 'h'>> = {
  line: { w: 8, h: 3 },
  kpi: { w: 4, h: 2 },
  bar: { w: 4, h: 3 },
  donut: { w: 4, h: 3 },
  area: { w: 4, h: 3 },
  alert_queue: { w: 5, h: 2 },
  compliance: { w: 4, h: 2 },
  retrato: { w: 4, h: 2 },
  semaforo: { w: 5, h: 2 },
  engagement: { w: 3, h: 2 },
};

/** Lote 2 #34 · mínimos por tipo (linha/área/barras 4×3, donut 3×3, KPI 2×2). */
export const CHART_MIN_SIZE: Record<ChartKind, Pick<ChartLayout, 'w' | 'h'>> = {
  line: { w: 4, h: 3 },
  kpi: { w: 2, h: 2 },
  bar: { w: 4, h: 3 },
  donut: { w: 3, h: 3 },
  area: { w: 4, h: 3 },
  alert_queue: { w: 3, h: 2 },
  compliance: { w: 3, h: 2 },
  retrato: { w: 3, h: 2 },
  semaforo: { w: 3, h: 2 },
  engagement: { w: 3, h: 2 },
};

export const CHART_MIN_SIZE_HINT = 'Tamanho mínimo deste gráfico';
/** #6 · esconde legenda abaixo desta largura útil do plot. */
export const CHART_LEGEND_HIDE_WIDTH_PX = 360;

export const CARD_DENSE_PERIOD_OPTIONS: { value: CardDensePeriod; label: string }[] = [
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
  { value: 'all', label: 'Tudo' },
];

export const DASHBOARD_CREATE_CTA = {
  title: 'Criar gráfico com o Bud',
  description: 'Peça em palavras ou escolha um pré-definido',
  action: 'Novo gráfico',
} as const;

/** Layout Figma 99:5 (trilha Clube · dashboard padrão). */
export const DEFAULT_CHART_LAYOUTS: Record<string, ChartLayout> = {
  fila_alertas: { x: 0, y: 0, w: 5, h: 2 },
  compliance_janela: { x: 5, y: 0, w: 4, h: 2 },
  engajamento_clube: { x: 9, y: 0, w: 3, h: 2 },
  retrato_grupo: { x: 0, y: 2, w: 4, h: 2 },
  semaforo_bemestar: { x: 4, y: 2, w: 5, h: 2 },
  /** Slot vazio "Novo gráfico" em 99:5 — não é card persistido. */
  novo_grafico_slot: { x: 9, y: 2, w: 3, h: 2 },
  saude_grupo_30d: { x: 8, y: 2, w: 4, h: 2 },
  adesao_pesquisa_saude: { x: 0, y: 0, w: 4, h: 2 },
  qv_dimensoes: { x: 4, y: 0, w: 4, h: 2 },
  uso_bud: { x: 8, y: 0, w: 4, h: 3 },
  impacto_trabalho_estudo: { x: 0, y: 2, w: 6, h: 3 },
  companion_ativo: { x: 0, y: 0, w: 4, h: 2 },
  uso_atividades: { x: 4, y: 0, w: 4, h: 3 },
  // legado Figma 4:7 (placeholders) — mínimos lote 2 #34
  'line-placeholder': { x: 0, y: 0, w: 8, h: 3 },
  'kpi-a': { x: 8, y: 0, w: 4, h: 2 },
  'kpi-b': { x: 8, y: 2, w: 4, h: 2 },
  'bars-placeholder': { x: 0, y: 3, w: 4, h: 3 },
  'donut-placeholder': { x: 4, y: 3, w: 4, h: 3 },
  'area-placeholder': { x: 8, y: 4, w: 4, h: 3 },
};

export const SAVED_CHART_TOAST_DURATION_MS = 3000;
export const NEW_CHART_HIGHLIGHT_MS = 8000;
export const NEW_CHART_TAG = 'Novo';
export const NEW_CHART_FOOTER = 'Salvo agora · criado com o Bud';
export const COPY_SUFFIX = ' (cópia)';
