import type { ChartLocalPeriod } from '@/features/charts/charts.types';

export interface ChartLocalPeriodSelectProps {
  value?: ChartLocalPeriod;
  onChange?: (period: ChartLocalPeriod) => void;
  className?: string;
}
