import { CHART_LOCAL_PERIODS } from '@/features/charts/densidade';
import type { ChartLocalPeriod } from '@/features/charts/charts.types';
import { cn } from '@/lib/utils';

import { chartCardStyles as styles } from './ChartCard.styles';
import type { ChartLocalPeriodSelectProps } from './ChartLocalPeriodSelect.types';

export function ChartLocalPeriodSelect({
  value = 'tudo',
  onChange,
  className,
}: ChartLocalPeriodSelectProps) {
  return (
    <div
      className={cn(styles.localPeriod, className)}
      role="group"
      aria-label="Período deste gráfico"
    >
      {CHART_LOCAL_PERIODS.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            className={cn(styles.localPeriodChip, selected && styles.localPeriodChipOn)}
            onClick={(event) => {
              event.stopPropagation();
              onChange?.(option.id as ChartLocalPeriod);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
