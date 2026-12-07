import type { PointerEvent, ReactNode } from 'react';

import type {
  AlertQueueItem,
  CardDensePeriod,
  ChartLocalPeriod,
  DashboardChart,
  DashboardPeriod,
} from '@/features/charts/charts.types';

export type ChartCardAction = 'rename' | 'duplicate' | 'delete';

export type ChartResizeAxis = 'x' | 'y' | 'xy';

export interface ChartCardProps {
  chart: DashboardChart;
  onAction: (action: ChartCardAction, chart: DashboardChart) => void;
  className?: string;
  editing?: boolean;
  highlighted?: boolean;
  selected?: boolean;
  dragging?: boolean;
  /** Em resize no mínimo do tipo (#34). */
  atMinSize?: boolean;
  onSelect?: () => void;
  onMovePointerDown?: (event: PointerEvent<HTMLButtonElement>) => void;
  onResizePointerDown?: (event: PointerEvent<HTMLButtonElement>, axis: ChartResizeAxis) => void;
  onDensePeriodChange?: (chartId: string, period: CardDensePeriod) => void;
  showAxis?: boolean;
  onRetry?: () => void;
  /** Builder preview: sem menu ⋯ (Spec Novo gráfico). */
  hideMenu?: boolean;
  onAlertOpen?: (item: AlertQueueItem) => void;
  onPrescribeCheckin?: () => void;
  /** Builder/dashboard: troca o período local do card (densidade). */
  onLocalPeriodChange?: (period: ChartLocalPeriod) => void;
}

export interface ChartCardMenuProps {
  chartTitle: string;
  onAction: (action: ChartCardAction) => void;
  showRemoveTrilha?: boolean;
  /** Dashboard: true. Chat inline: false (Spec · sem Duplicar). */
  allowDuplicate?: boolean;
}

export interface ChartCardFooterMeta {
  /** Tamanho da amostra / n de pontos */
  n?: number | string;
  /** Período exibido (ex.: "Últimos 30 dias") */
  period?: string;
  /** Avisos (ex.: k-anonimato, restrições) */
  notices?: string;
}

export interface ChartCardFrameProps {
  title: string;
  tag?: ReactNode;
  menu?: ReactNode;
  /** Chip denso 7d/30d/90d/Tudo (#31), antes do menu. */
  headerExtra?: ReactNode;
  footer?: ReactNode;
  /** Rodapé estruturado · n · período · avisos (Spec §6.3) */
  footerMeta?: ChartCardFooterMeta;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  footerClassName?: string;
  /** Escopo do filtro de categoria do dashboard (ex.: "Sub-17, Sub-20" ou "todos"). */
  scopeLabel?: string;
  editing?: boolean;
  highlighted?: boolean;
  selected?: boolean;
  dragging?: boolean;
  atMinSize?: boolean;
  minSizeHint?: ReactNode;
  dragHandle?: ReactNode;
  resizeHandle?: ReactNode;
  onSelect?: () => void;
  localPeriod?: ChartLocalPeriod;
  onLocalPeriodChange?: (period: ChartLocalPeriod) => void;
  showLocalPeriod?: boolean;
}

export interface DeleteChartDialogProps {
  chartTitle: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export interface RenameChartDialogProps {
  chartTitle: string | null;
  onCancel: () => void;
  onConfirm: (title: string) => void;
}

export interface DashboardPeriodSelectProps {
  value: DashboardPeriod;
  onChange: (value: DashboardPeriod) => void;
  disabled?: boolean;
  cicloLabel?: string;
}

export interface DashboardCategorySelectProps {
  /** Categorias do Elenco (grupos do psicólogo). */
  options: string[];
  /** Vazio = todas. */
  value: string[];
  onChange?: (value: string[]) => void;
  /** Fora do modo edição o chip só informa o filtro ativo. */
  readOnly?: boolean;
}

export interface ChartGridProps {
  charts: DashboardChart[];
  editing: boolean;
  stacked: boolean;
  selectedId: string | null;
  onSelect: (chartId: string) => void;
  onAction: (action: ChartCardAction, chart: DashboardChart) => void;
  onLayoutsChange: (charts: DashboardChart[]) => void;
  onDensePeriodChange?: (chartId: string, period: CardDensePeriod) => void;
  onAlertOpen?: (item: AlertQueueItem) => void;
  onPrescribeCheckin?: () => void;
  showNewChartSlot?: boolean;
  onLocalPeriodChange?: (chartId: string, period: ChartLocalPeriod) => void;
}

export interface ChartEditToolbarProps {
  disabled?: boolean;
  onDelete: () => void;
  onFinish: () => void;
}
