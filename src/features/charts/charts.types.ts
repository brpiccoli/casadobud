export type ChartOrigin = 'preset' | 'custom' | 'padrao';

export type DashboardPeriod = 'last7Days' | 'last30Days' | 'last90Days' | 'season' | 'custom';

/** Seletor local do card quando a densidade reagrupa (não muda o período do dashboard). */
export type ChartLocalPeriod = '7d' | '30d' | '90d' | 'tudo';

/** Seletor denso no card reagrupado (Figma Dashboard v3 · 7d · 30d · 90d · Tudo). */
export type CardDensePeriod = '7d' | '30d' | '90d' | 'all';

export type ChartCardStatus =
  'ok' | 'SEM_DADOS' | 'N_INSUFICIENTE' | 'K_ANONIMATO' | 'TRILHA_INDISPONIVEL' | 'ERRO';

export type KpiTrend = 'up' | 'down' | 'flat';

export interface ChartLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ChartPoint {
  label: string;
  value: number;
  comparison?: number;
  /** k efetivo do ponto; < 5 → suprimido */
  k?: number;
}

export interface ChartFooterMeta {
  n?: number | string;
  period?: string;
  notices?: string;
  kHidden?: number;
}

interface DashboardChartBase {
  id: string;
  title: string;
  origin: ChartOrigin;
  footer: string;
  layout: ChartLayout;
  isNew?: boolean;
  status?: ChartCardStatus;
  footerMeta?: ChartFooterMeta;
  usaPeriodoGlobal?: boolean;
  /** Período local do card quando reagrupado (#31); salvo no card. */
  densePeriod?: CardDensePeriod;
  /** Rodapé humano do reagrupamento (ex.: "agrupado por semana"). */
  agrupamentoHint?: string;
  presetId?: string;
  /** Escopo do filtro de categoria na leitura: categorias escolhidas ou "todos". Nunca gravado. */
  groupScope?: string;
  /** Período só deste card (densidade); não altera o período global do dashboard. */
  periodoLocal?: ChartLocalPeriod;
  /** Mostra 7d · 30d · 90d · Tudo no cabeçalho quando a série cheia passou do limite. */
  showLocalPeriod?: boolean;
}

export interface ChartLegend {
  value: string;
  comparison?: string;
}

export interface SeriesChart extends DashboardChartBase {
  kind: 'line' | 'bar' | 'area';
  /** Rótulos dos eixos (GraphSpec `eixo_x` / `eixo_y`). */
  eixoX?: string;
  eixoY?: string;
  points: ChartPoint[];
  /** Série completa antes do filtro/densidade local (para o seletor 7d/30d/90d/Tudo). */
  rawPoints?: ChartPoint[];
  /** Lista completa (top + resto) quando barras passaram de BARRAS_MAX — “Ver todos”. */
  overflowPoints?: ChartPoint[];
  highlightIndex?: number;
  legend?: ChartLegend;
}

export interface DonutChart extends DashboardChartBase {
  kind: 'donut';
  percentage: number;
}

export interface KpiChart extends DashboardChartBase {
  kind: 'kpi';
  value: string;
  caption: string;
  trend: KpiTrend;
}

/** Níveis da fila (Spec §4.4 / motor de alertas). */
export type AlertNivel = 'vermelho_urgente' | 'vermelho' | 'ambar' | 'azul' | 'cinza';

export interface AlertQueueItem {
  id: string;
  participanteId?: string;
  titulo: string;
  detalhe: string;
  nivel: AlertNivel;
  /** SLA relativo (ex.: "há 22 min", "fecha em 4h"). */
  slaLabel?: string;
  actionLabel: 'abrir' | 'ver' | 'Registrar intervenção';
  /** Chip "Reaberto · nª vez" quando reabertura_n > 0. */
  reabertoChip?: string | null;
  /** Ex.: "2 detecções". */
  deteccoesLabel?: string | null;
  /** Popover "Por que este alerta". */
  why?: {
    motivoTexto: string;
    encerramentoAnterior?: { dataLabel: string; forma: string } | null;
  } | null;
}

export interface AlertQueueChart extends DashboardChartBase {
  kind: 'alert_queue';
  items: AlertQueueItem[];
}

export interface CompliancePendingItem {
  id: string;
  nome: string;
  atrasoLabel: string;
  participanteId?: string;
}

export interface ComplianceChart extends DashboardChartBase {
  kind: 'compliance';
  percentage: number;
  pendentesLabel: string;
  pendentes: CompliancePendingItem[];
  janelaAviso?: string;
}

export type RetratoTrend = 'up' | 'down' | 'flat' | 'suppressed';

export interface RetratoDomainRow {
  id: string;
  label: string;
  count: number | null;
  pct: number | null;
  trend: RetratoTrend;
  /** k < 5 → célula suprimida. */
  suppressed?: boolean;
}

export interface RetratoChart extends DashboardChartBase {
  kind: 'retrato';
  domains: RetratoDomainRow[];
}

export type SemaforoSeverity = 'red' | 'amber' | 'blue' | 'gray' | 'none';

export interface SemaforoRow {
  id: string;
  nome: string;
  participanteId?: string;
  cells: SemaforoSeverity[];
  tag?: string;
}

export interface SemaforoChart extends DashboardChartBase {
  kind: 'semaforo';
  dayLabels: string[];
  rows: SemaforoRow[];
  prescribeLabel?: string;
}

export interface EngagementChart extends DashboardChartBase {
  kind: 'engagement';
  checkinPct: number;
  checkinCaption: string;
  checkinTrend: KpiTrend;
  pesquisaPct: number;
  pesquisaCaption: string;
  sparkline?: number[];
  sparklineCaption?: string;
}

export type DashboardChart =
  | SeriesChart
  | DonutChart
  | KpiChart
  | AlertQueueChart
  | ComplianceChart
  | RetratoChart
  | SemaforoChart
  | EngagementChart;

export type ChartKind = DashboardChart['kind'];

export interface StoredDashboard {
  version: 2;
  initialized: boolean;
  items: DashboardChart[];
  periodoGlobal?: DashboardPeriod;
  customRangeDays?: number;
  /** `dashboard.filtro_grupos[]` · vazio = todas as categorias. */
  filtroGrupos?: string[];
}

export interface DashboardSeedContext {
  trilha: 'clube' | 'instituicao';
  papel: 'psicologo' | 'gestao' | 'admin_instituicao';
}
