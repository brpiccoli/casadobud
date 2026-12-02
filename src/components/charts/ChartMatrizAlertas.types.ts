export type AlertSeverity = 'red' | 'amber' | 'blue' | 'gray' | 'none';

export interface AlertMatrixCell {
  id: string;
  label?: string;
  severity: AlertSeverity;
}

export interface ChartMatrizAlertasProps {
  cells: AlertMatrixCell[];
  columns?: number;
  className?: string;
}
