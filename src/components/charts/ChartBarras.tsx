import type { SeriesChart } from '@/features/charts/charts.types';

import { ChartVisual } from './ChartVisual';

export interface ChartBarrasProps {
  chart: SeriesChart;
  showAxis?: boolean;
}

export function ChartBarras({ chart, showAxis }: ChartBarrasProps) {
  return <ChartVisual chart={{ ...chart, kind: 'bar' }} showAxis={showAxis} />;
}
