import type { CompliancePendingItem } from '@/features/charts/charts.types';

export interface ChartComplianceJanelaProps {
  percentage: number;
  pendentesLabel: string;
  pendentes: CompliancePendingItem[];
  janelaAviso?: string;
  className?: string;
}
