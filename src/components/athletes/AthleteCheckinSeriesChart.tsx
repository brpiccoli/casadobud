import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { ChartTooltipContent } from '@/components/charts/ChartTooltip';
import { Chip } from '@/components/ui/chip';
import { checkinComposite } from '@/features/athletes/athletes.utils';
import { CHART_COLORS } from '@/features/charts/charts.constants';

import { athleteCardsStyles as styles } from './AthleteCards.styles';
import type { AthleteCheckinSeriesChartProps } from './AthleteCards.types';

const COMPOSITE_ID = 'composto';
const AXIS_TICK = { fill: CHART_COLORS.axis, fontSize: 11 } as const;

export function AthleteCheckinSeriesChart({ series }: AthleteCheckinSeriesChartProps) {
  const [selectedId, setSelectedId] = useState(COMPOSITE_ID);
  const composite = useMemo(() => checkinComposite(series), [series]);
  const selectedItem = series.itens.find((item) => item.id === selectedId);
  const values = selectedItem?.valores ?? composite;
  const seriesName = selectedItem?.label ?? 'Composto';
  const data = values.map((value, index) => ({ label: series.dias[index] ?? '', value }));

  if (series.dias.length === 0) {
    return (
      <p className={styles.emptyText}>
        Ainda sem respostas. O gráfico aparece quando o atleta responder o primeiro check-in.
      </p>
    );
  }

  return (
    <>
      <div className={styles.itemChips}>
        {[{ id: COMPOSITE_ID, label: 'Composto' }, ...series.itens].map((option) => (
          <Chip
            key={option.id}
            size="sm"
            className="h-6.5 px-2.5 text-meta"
            selected={selectedId === option.id}
            aria-pressed={selectedId === option.id}
            onClick={() => setSelectedId(option.id)}
          >
            {option.label}
          </Chip>
        ))}
      </div>
      <div className={styles.chartArea}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={AXIS_TICK}
              interval="preserveStartEnd"
              minTickGap={32}
            />
            <YAxis
              domain={[0, 10]}
              ticks={[0, 5, 10]}
              width={28}
              axisLine={false}
              tickLine={false}
              tick={AXIS_TICK}
            />
            <Tooltip
              cursor={{ stroke: CHART_COLORS.grid }}
              content={<ChartTooltipContent />}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="value"
              name={seriesName}
              stroke={CHART_COLORS.primary}
              strokeWidth={2}
              dot={{ r: 2.5, fill: CHART_COLORS.primary, strokeWidth: 0 }}
              activeDot={{ r: 4, fill: CHART_COLORS.primary }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
