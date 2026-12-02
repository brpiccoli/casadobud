import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { CHART_COLORS } from '@/features/charts/charts.constants';
import { cn } from '@/lib/utils';

import type { ChartBarrasHProps } from './ChartBarrasH.types';
import { ChartTooltipContent } from './ChartTooltip';

const GRID_PROPS = {
  stroke: CHART_COLORS.grid,
  horizontal: false,
} as const;

const AXIS_TICK = {
  fill: CHART_COLORS.axis,
  fontSize: 12,
} as const;

export function ChartBarrasH({ chart, showAxis = true, className }: ChartBarrasHProps) {
  return (
    <div className={cn('h-full min-h-[120px] w-full', className)}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={chart.points}
          margin={{ top: 8, right: 12, bottom: 4, left: 8 }}
          barCategoryGap="28%"
        >
          <CartesianGrid {...GRID_PROPS} />
          <XAxis type="number" hide={!showAxis} axisLine={false} tickLine={false} tick={AXIS_TICK} />
          <YAxis
            type="category"
            dataKey="label"
            width={showAxis ? 56 : 0}
            hide={!showAxis}
            axisLine={false}
            tickLine={false}
            tick={AXIS_TICK}
          />
          <Tooltip
            cursor={{ fill: 'var(--muted)' }}
            content={<ChartTooltipContent />}
            isAnimationActive={false}
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {chart.points.map((point, index) => (
              <Cell
                key={point.label}
                fill={
                  index === chart.highlightIndex ? CHART_COLORS.primary : CHART_COLORS.inactiveBar
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
