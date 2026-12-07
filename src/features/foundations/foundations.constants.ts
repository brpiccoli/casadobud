import type { AlertMatrixCell } from '@/components/charts/ChartMatrizAlertas.types';
import type { SeriesChart } from '@/features/charts/charts.types';

import type { AxisSample, AxisSampleWidth, ColorSwatch, TypeSample } from './foundations.types';

export const COLOR_SWATCHES: ColorSwatch[] = [
  { label: 'bg', cssVar: '--background', className: 'bg-background' },
  { label: 'surface', cssVar: '--card', className: 'bg-card' },
  { label: 'pill', cssVar: '--pill', className: 'bg-pill' },
  { label: 'text', cssVar: '--foreground', className: 'bg-foreground' },
  { label: 'mint · acento', cssVar: '--mint', className: 'bg-mint' },
  { label: 'text-2', cssVar: '--muted-foreground', className: 'bg-muted-foreground' },
  { label: 'sage', cssVar: '--sage', className: 'bg-sage' },
  { label: 'slate', cssVar: '--slate', className: 'bg-slate' },
  { label: 'taupe', cssVar: '--taupe', className: 'bg-taupe' },
  { label: 'alert · red', cssVar: '--alert-red', className: 'bg-alert-red' },
  { label: 'alert · amber', cssVar: '--alert-amber', className: 'bg-alert-amber' },
  { label: 'alert · orange', cssVar: '--alert-orange', className: 'bg-alert-orange' },
  { label: 'alert · blue', cssVar: '--alert-blue', className: 'bg-alert-blue' },
  { label: 'alert · gray', cssVar: '--alert-gray', className: 'bg-alert-gray' },
  { label: 'semaforo · verde', cssVar: '--semaforo-green', className: 'bg-semaforo-green' },
];

export const TYPE_SCALE: TypeSample[] = [
  { token: 'display', className: 'font-heading text-display', sample: 'Display' },
  { token: 'title', className: 'font-heading text-title', sample: 'Título' },
  { token: 'headline', className: 'font-heading text-headline', sample: 'Destaque' },
  { token: 'subhead', className: 'font-heading text-subhead', sample: 'Seção' },
  { token: 'prompt', className: 'text-prompt', sample: 'Envie uma mensagem' },
  { token: 'body-lg', className: 'text-body-lg', sample: 'Campo e título de card' },
  { token: 'ui', className: 'text-ui', sample: 'Botão e item de menu' },
  { token: 'copy', className: 'text-copy', sample: 'Parágrafo de apoio' },
  { token: 'ui-sm', className: 'text-ui-sm', sample: 'Chip e lista' },
  { token: 'small', className: 'text-small', sample: 'Botão pequeno' },
  { token: 'caption', className: 'text-caption', sample: 'Label de campo' },
  { token: 'meta', className: 'text-meta', sample: 'Rodapé e metadados' },
  { token: 'overline', className: 'text-overline uppercase', sample: 'Rótulo de seção' },
  { token: 'micro', className: 'text-micro uppercase', sample: 'Tag' },
];

export const ANATOMY_CHART: SeriesChart = {
  id: 'foundations-anatomy',
  kind: 'line',
  origin: 'preset',
  title: 'Título do gráfico',
  footer: 'Rodapé · atualização e origem',
  layout: { x: 0, y: 0, w: 8, h: 2 },
  points: [
    { label: '1', value: 40 },
    { label: '2', value: 44 },
    { label: '3', value: 50 },
    { label: '4', value: 52 },
    { label: '5', value: 46 },
    { label: '6', value: 38 },
    { label: '7', value: 36 },
    { label: '8', value: 42 },
    { label: '9', value: 52 },
    { label: '10', value: 58 },
  ],
};

export const HORIZONTAL_BARS_CHART: SeriesChart = {
  id: 'foundations-barras-h',
  kind: 'bar',
  origin: 'preset',
  title: 'Domínios positivos',
  footer: '',
  layout: { x: 0, y: 0, w: 4, h: 2 },
  highlightIndex: 0,
  points: [
    { label: 'Ansiedade', value: 14 },
    { label: 'Humor', value: 12 },
    { label: 'QV baixa', value: 10 },
    { label: 'Produtiv.', value: 17 },
    { label: 'PS', value: 2 },
  ],
};

export const ALERT_MATRIX_CELLS: AlertMatrixCell[] = [
  { id: 'a1', severity: 'red', label: 'risco' },
  { id: 'a2', severity: 'amber', label: 'atenção' },
  { id: 'a3', severity: 'blue', label: 'info' },
  { id: 'a4', severity: 'gray', label: 'neutro' },
  { id: 'a5', severity: 'none', label: 'vazio' },
  { id: 'a6', severity: 'amber', label: 'atenção' },
  { id: 'a7', severity: 'red', label: 'risco' },
  { id: 'a8', severity: 'blue', label: 'info' },
  { id: 'a9', severity: 'none', label: 'vazio' },
  { id: 'a10', severity: 'gray', label: 'neutro' },
  { id: 'a11', severity: 'amber', label: 'atenção' },
  { id: 'a12', severity: 'none', label: 'vazio' },
  { id: 'a13', severity: 'blue', label: 'info' },
  { id: 'a14', severity: 'red', label: 'risco' },
];

const WEEK_DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const WEEK_VALUES = [22, 31, 18, 36, 27, 33, 20];
const WEEK_COMPARISON = [17, 24, 26, 28, 19, 25, 15];

const AXIS_LAYOUT = { x: 0, y: 0, w: 4, h: 2 } as const;

function axisSeries(
  id: string,
  kind: SeriesChart['kind'],
  title: string,
  withComparison: boolean,
): SeriesChart {
  return {
    id,
    kind,
    origin: 'custom',
    title,
    footer: '',
    layout: AXIS_LAYOUT,
    eixoX: 'Dia da semana',
    eixoY: 'Check-ins',
    highlightIndex: 3,
    points: WEEK_DAYS.map((label, index) => ({
      label,
      value: WEEK_VALUES[index],
      ...(withComparison ? { comparison: WEEK_COMPARISON[index] } : {}),
    })),
  };
}

export const AXIS_SAMPLES: AxisSample[] = [
  {
    id: 'linha',
    kind: 'linha',
    title: 'Linha',
    chart: axisSeries('axis-linha', 'line', 'Check-ins por dia', false),
  },
  {
    id: 'barras',
    kind: 'barras',
    title: 'Barras',
    chart: axisSeries('axis-barras', 'bar', 'Check-ins por dia', false),
  },
  {
    id: 'barras-h',
    kind: 'barrasH',
    title: 'Barras horizontais',
    chart: axisSeries('axis-barras-h', 'bar', 'Check-ins por dia', false),
  },
  {
    id: 'pareadas',
    kind: 'pareadas',
    title: 'Barras pareadas',
    chart: axisSeries('axis-pareadas', 'bar', 'Sub-17 e Sub-15 por dia', true),
  },
  {
    id: 'area',
    kind: 'area',
    title: 'Área',
    chart: axisSeries('axis-area', 'area', 'Check-ins por dia', false),
  },
];

export const AXIS_SAMPLE_WIDTHS: AxisSampleWidth[] = [
  { id: 'estreito', label: 'Estreito', className: 'w-64' },
  { id: 'medio', label: 'Médio', className: 'w-96' },
  { id: 'largo', label: 'Largo', className: 'w-[34rem]' },
];
