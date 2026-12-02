import type { ChartPoint } from '@/features/charts/charts.types';

export interface ChartBarrasHProps {
  chart: {
    points: ChartPoint[];
    highlightIndex?: number;
  };
  showAxis?: boolean;
  className?: string;
}
