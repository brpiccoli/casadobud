import type { PointerEvent, ReactNode } from 'react';

import type {
  AlertQueueItem,
  DashboardChart,
  DashboardPeriod,
} from '@/features/charts/charts.types';

export type ChartCardAction = 'rename' | 'duplicate' | 'expand' | 'delete';

export interface ChartCardProps {
  chart: DashboardChart;
  onAction: (action: ChartCardAction, chart: DashboardChart) => void;
  className?: string;
  editing?: boolean;
  highlighted?: boolean;
  selected?: boolean;
  dragging?: boolean;
  onSelect?: () => void;
  onMovePointerDown?: (event: PointerEvent<HTMLButtonElement>) => void;
  onResizePointerDown?: (event: PointerEvent<HTMLButtonElement>) => void;
  showAxis?: boolean;
  onRetry?: () => void;
  /** Builder preview: sem menu ⋯ (Spec Novo gráfico). */
  hideMenu?: boolean;
  onAlertOpen?: (item: AlertQueueItem) => void;
  onPrescribeCheckin?: () => void;
  onNewChartSlot?: () => void;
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
  footer?: ReactNode;
  /** Rodapé estruturado · n · período · avisos (Spec §6.3) */
  footerMeta?: ChartCardFooterMeta;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  footerClassName?: string;
  editing?: boolean;
  highlighted?: boolean;
  selected?: boolean;
  dragging?: boolean;
  dragHandle?: ReactNode;
  resizeHandle?: ReactNode;
  onSelect?: () => void;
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

export interface ExpandChartDialogProps {
  chart: DashboardChart | null;
  onClose: () => void;
  onAction: (action: ChartCardAction, chart: DashboardChart) => void;
  /** psicologo vê nomes; gestão só agregado */
  papel?: 'psicologo' | 'gestao' | 'admin_instituicao';
}

export interface DashboardPeriodSelectProps {
  value: DashboardPeriod;
  onChange: (value: DashboardPeriod) => void;
  disabled?: boolean;
  cicloLabel?: string;
}

export interface ChartGridProps {
  charts: DashboardChart[];
  editing: boolean;
  stacked: boolean;
  selectedId: string | null;
  onSelect: (chartId: string) => void;
  onAction: (action: ChartCardAction, chart: DashboardChart) => void;
  onLayoutsChange: (charts: DashboardChart[]) => void;
  onAlertOpen?: (item: AlertQueueItem) => void;
  onPrescribeCheckin?: () => void;
  showNewChartSlot?: boolean;
  onNewChartSlot?: () => void;
}

export interface ChartEditToolbarProps {
  disabled?: boolean;
  onExpand: () => void;
  onShrink: () => void;
  onDelete: () => void;
  onFinish: () => void;
}
