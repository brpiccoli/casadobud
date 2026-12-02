import { cn } from '@/lib/utils';

import { alertSeverityVariants, chartMatrizAlertasStyles as styles } from './ChartMatrizAlertas.styles';
import type { ChartMatrizAlertasProps } from './ChartMatrizAlertas.types';

export function ChartMatrizAlertas({ cells, columns = 7, className }: ChartMatrizAlertasProps) {
  return (
    <div
      className={cn(styles.root, className)}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      role="img"
      aria-label="Matriz de alertas por severidade"
    >
      {cells.map((cell) => (
        <span
          key={cell.id}
          className={alertSeverityVariants({ severity: cell.severity })}
          title={cell.label}
          aria-label={cell.label ?? cell.severity}
        />
      ))}
    </div>
  );
}
