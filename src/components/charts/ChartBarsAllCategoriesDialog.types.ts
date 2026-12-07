import type { ChartPoint } from '@/features/charts/charts.types';

export interface ChartBarsAllCategoriesDialogProps {
  open: boolean;
  title: string;
  points: ChartPoint[];
  onOpenChange: (open: boolean) => void;
}
