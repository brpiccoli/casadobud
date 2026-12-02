import type { DonutChart } from '@/features/charts/charts.types';

import { ChartVisual } from './ChartVisual';

export interface ChartDonutProps {
  chart: DonutChart;
}

export function ChartDonut({ chart }: ChartDonutProps) {
  return <ChartVisual chart={{ ...chart, kind: 'donut' }} />;
}
