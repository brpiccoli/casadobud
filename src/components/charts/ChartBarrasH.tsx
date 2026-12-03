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

import {
  AXIS_LABEL_X_HEIGHT,
  AXIS_LABEL_X_HEIGHT_PLAIN,
  AXIS_LABEL_Y_WIDTH,
} from './ChartAxes.styles';
import { AXIS_TICK, bottomAxisLabel, leftAxisLabel } from './ChartAxes.utils';
import type { ChartBarrasHProps } from './ChartBarrasH.types';
import { ChartTooltipContent } from './ChartTooltip';

const GRID_PROPS = {
  stroke: CHART_COLORS.grid,
  horizontal: false,
} as const;

const CATEGORY_WIDTH = 56;

export function ChartBarrasH({ chart, showAxis = true, className }: ChartBarrasHProps) {
  const categoryWidth = chart.eixoX ? CATEGORY_WIDTH + AXIS_LABEL_Y_WIDTH : CATEGORY_WIDTH;

  return (
    <div className={cn('h-full min-h-[120px] w-full', className)}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={chart.points}
          margin={{ top: 8, right: 12, bottom: showAxis ? 8 : 4, left: 8 }}
          barCategoryGap="28%"
        >
          <CartesianGrid {...GRID_PROPS} />
          <XAxis
            type="number"
            hide={!showAxis}
            axisLine={false}
            tickLine={false}
            tick={AXIS_TICK}
            height={chart.eixoY ? AXIS_LABEL_X_HEIGHT : AXIS_LABEL_X_HEIGHT_PLAIN}
            label={showAxis ? bottomAxisLabel(chart.eixoY) : undefined}
          />
          <YAxis
            type="category"
            dataKey="label"
            interval={0}
            width={showAxis ? categoryWidth : 0}
            hide={!showAxis}
            axisLine={false}
            tickLine={false}
            tick={AXIS_TICK}
            label={showAxis ? leftAxisLabel(chart.eixoX) : undefined}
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
