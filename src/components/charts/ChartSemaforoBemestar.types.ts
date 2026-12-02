import type { SemaforoRow } from '@/features/charts/charts.types';

export interface ChartSemaforoBemestarProps {
  dayLabels: string[];
  rows: SemaforoRow[];
  prescribeLabel?: string;
  onPrescribe?: () => void;
  className?: string;
}
