import { ArrowDown, ArrowUp } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';

import { CHART_COLORS } from '@/features/charts/charts.constants';
import { cn } from '@/lib/utils';

import { chartEngajamentoStyles as styles } from './ChartEngajamento.styles';
import type { ChartEngajamentoProps } from './ChartEngajamento.types';

export function ChartEngajamento({
  checkinPct,
  checkinCaption,
  checkinTrend,
  pesquisaPct,
  pesquisaCaption,
  sparkline,
  sparklineCaption,
  className,
}: ChartEngajamentoProps) {
  const TrendIcon = checkinTrend === 'down' ? ArrowDown : ArrowUp;
  const sparkData = (sparkline ?? []).map((value, index) => ({ index, value }));

  return (
    <div className={cn(styles.root, className)}>
      <div className={styles.block}>
        <p className={styles.value}>{checkinPct}%</p>
        <p className={styles.caption}>
          {checkinTrend !== 'flat' ? <TrendIcon className="size-3.5 text-mint" aria-hidden /> : null}
          {checkinCaption}
        </p>
      </div>
      <div className={styles.block}>
        <p className={styles.valueSecondary}>{pesquisaPct}%</p>
        <p className={styles.caption}>{pesquisaCaption}</p>
      </div>
      {sparkData.length > 0 ? (
        <div className={styles.sparkWrap}>
          {sparklineCaption ? <p className={styles.sparkLabel}>{sparklineCaption}</p> : null}
          <div className={styles.spark}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}
    </div>
  );
}
