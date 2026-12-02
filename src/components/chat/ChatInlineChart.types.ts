import type { ChartCardAction } from '@/components/charts/ChartCard.types';
import type { DashboardChart } from '@/features/charts/charts.types';

export interface ChatInlineChartProps {
  chart: DashboardChart;
  versionLabel?: string;
  onOpen: () => void;
  onSave?: () => void;
  onAction: (action: ChartCardAction) => void;
}
