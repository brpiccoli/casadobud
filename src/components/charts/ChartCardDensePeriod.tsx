import { CARD_DENSE_PERIOD_OPTIONS } from '@/features/charts/charts.constants';
import type { CardDensePeriod } from '@/features/charts/charts.types';
import { cn } from '@/lib/utils';

import { chartCardDensePeriodStyles as styles } from './ChartCardDensePeriod.styles';
import type { ChartCardDensePeriodProps } from './ChartCardDensePeriod.types';

export function ChartCardDensePeriod({ value, onChange, disabled = false }: ChartCardDensePeriodProps) {
  return (
    <div className={styles.root} role="group" aria-label="Período do gráfico">
      {CARD_DENSE_PERIOD_OPTIONS.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            className={cn(styles.option, active && styles.active)}
            onClick={(event) => {
              event.stopPropagation();
              onChange(option.value as CardDensePeriod);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
