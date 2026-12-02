import { cn } from '@/lib/utils';

import { alertDotVariants, chartFilaAlertasStyles as styles } from './ChartFilaAlertas.styles';
import type { ChartFilaAlertasProps } from './ChartFilaAlertas.types';

export function ChartFilaAlertas({ items, onOpen, className }: ChartFilaAlertasProps) {
  if (items.length === 0) {
    return (
      <p className={cn('text-ui-sm text-muted-foreground', className)}>
        Nenhum alerta aberto. Bom sinal.
      </p>
    );
  }

  return (
    <ul className={cn(styles.root, className)}>
      {items.map((item) => (
        <li key={item.id} className={styles.row}>
          <span className={alertDotVariants({ nivel: item.nivel })} aria-hidden />
          <div className={styles.textBlock}>
            <p className={styles.title}>{item.titulo}</p>
            <p className={styles.detail}>
              {item.detalhe}
              {item.slaLabel ? ` · ${item.slaLabel}` : null}
            </p>
          </div>
          <button
            type="button"
            className={styles.action}
            onClick={(event) => {
              event.stopPropagation();
              onOpen?.(item);
            }}
          >
            {item.actionLabel}
          </button>
        </li>
      ))}
    </ul>
  );
}
