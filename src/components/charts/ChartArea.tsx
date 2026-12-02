import type { SeriesChart } from '@/features/charts/charts.types';

import { ChartVisual } from './ChartVisual';

export interface ChartAreaProps {
  chart: SeriesChart;
  showAxis?: boolean;
}

export function ChartArea({ chart, showAxis }: ChartAreaProps) {
  return <ChartVisual chart={{ ...chart, kind: 'area' }} showAxis={showAxis} />;
}
