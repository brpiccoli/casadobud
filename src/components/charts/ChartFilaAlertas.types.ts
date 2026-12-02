import type { AlertQueueItem } from '@/features/charts/charts.types';

export interface ChartFilaAlertasProps {
  items: AlertQueueItem[];
  onOpen?: (item: AlertQueueItem) => void;
  className?: string;
}
