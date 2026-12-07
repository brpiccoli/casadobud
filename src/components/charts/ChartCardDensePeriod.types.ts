import type { CardDensePeriod } from '@/features/charts/charts.types';

export interface ChartCardDensePeriodProps {
  value: CardDensePeriod;
  onChange: (value: CardDensePeriod) => void;
  disabled?: boolean;
}
