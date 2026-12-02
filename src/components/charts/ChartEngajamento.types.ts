import type { KpiTrend } from '@/features/charts/charts.types';

export interface ChartEngajamentoProps {
  checkinPct: number;
  checkinCaption: string;
  checkinTrend: KpiTrend;
  pesquisaPct: number;
  pesquisaCaption: string;
  sparkline?: number[];
  sparklineCaption?: string;
  className?: string;
}
