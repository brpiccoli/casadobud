import { ArrowDown, ArrowUp, Minus } from 'lucide-react';

import { cn } from '@/lib/utils';

import { chartRetratoGrupoStyles as styles, retratoTrendVariants } from './ChartRetratoGrupo.styles';
import type { ChartRetratoGrupoProps } from './ChartRetratoGrupo.types';

export function ChartRetratoGrupo({ domains, className }: ChartRetratoGrupoProps) {
  if (domains.length === 0) {
    return (
      <p className={cn('text-ui-sm text-muted-foreground', className)}>
        Nenhuma janela concluída ainda.
      </p>
    );
  }

  const maxPct = Math.max(
    ...domains.map((row) => (row.suppressed || row.pct == null ? 0 : row.pct)),
    1,
  );

  return (
    <ul className={cn(styles.root, className)}>
      {domains.map((row) => {
        if (row.suppressed || row.count == null || row.pct == null) {
          return (
            <li key={row.id} className={styles.row}>
              <span className={styles.label}>{row.label}</span>
              <span className={styles.suppressed} style={{ gridColumn: '2 / -1' }}>
                grupo pequeno demais para mostrar
              </span>
            </li>
          );
        }

        const TrendIcon = row.trend === 'down' ? ArrowDown : row.trend === 'up' ? ArrowUp : Minus;

        return (
          <li key={row.id} className={styles.row}>
            <span className={styles.label}>{row.label}</span>
            <div className={styles.track}>
              <div
                className={styles.fill}
                style={{ width: `${Math.max(8, (row.pct / maxPct) * 100)}%` }}
              />
            </div>
            <span className={styles.value}>
              {row.count} · {row.pct}%
            </span>
            <TrendIcon
              className={retratoTrendVariants({ trend: row.trend })}
              aria-hidden
            />
          </li>
        );
      })}
    </ul>
  );
}
