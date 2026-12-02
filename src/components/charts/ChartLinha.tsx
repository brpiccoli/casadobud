import type { SeriesChart } from '@/features/charts/charts.types';

import { ChartVisual } from './ChartVisual';

export interface ChartLinhaProps {
  chart: SeriesChart;
  showAxis?: boolean;
}

export function ChartLinha({ chart, showAxis }: ChartLinhaProps) {
  return <ChartVisual chart={{ ...chart, kind: 'line' }} showAxis={showAxis} />;
}
