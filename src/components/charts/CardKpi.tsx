import { ArrowDown, ArrowUp } from 'lucide-react';

import type { KpiChart } from '@/features/charts/charts.types';
import { cn } from '@/lib/utils';

import { chartCardStyles as styles, kpiTrendVariants } from './ChartCard.styles';

export interface CardKpiProps {
  chart: KpiChart;
  className?: string;
}

export function CardKpi({ chart, className }: CardKpiProps) {
  const TrendIcon = chart.trend === 'down' ? ArrowDown : ArrowUp;

  return (
    <div className={cn('flex min-h-0 flex-col justify-center', className)}>
      <p className={styles.kpiValue}>{chart.value}</p>
      <p className={cn(styles.kpiCaption, kpiTrendVariants({ trend: chart.trend }))}>
        {chart.trend === 'flat' ? null : <TrendIcon className="size-3.5" aria-hidden />}
        {chart.caption}
      </p>
    </div>
  );
}
