import { useId } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

import { CHART_COLORS } from '@/features/charts/charts.constants';
import type { DonutChart, SeriesChart } from '@/features/charts/charts.types';

import { CategoryAxis, ValueAxis } from './ChartAxes';
import type { CategoryTickInterval } from './ChartAxes.types';
import { resolveCategoryTickInterval } from './ChartAxes.utils';
import { chartCardStyles as styles } from './ChartCard.styles';
import { ChartTooltipContent } from './ChartTooltip';
import type { ChartVisualProps, HighlightDotProps } from './ChartVisual.types';

const GRID_PROPS = {
  stroke: CHART_COLORS.grid,
  vertical: false,
} as const;

function HighlightDot({ cx, cy, index, highlightIndex }: HighlightDotProps) {
  if (index !== highlightIndex || cx === undefined || cy === undefined) {
    return <g key={`dot-${index}`} />;
  }
  return <circle key={`dot-${index}`} cx={cx} cy={cy} r={4} fill={CHART_COLORS.primary} />;
}

function LineVisual({
  chart,
  showAxis,
  tickInterval,
}: {
  chart: SeriesChart;
  showAxis?: boolean;
  tickInterval: CategoryTickInterval;
}) {
  const hasComparison = chart.points.some((point) => point.comparison !== undefined);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={chart.points}
        margin={{ top: 12, right: showAxis ? 16 : 8, bottom: showAxis ? 8 : 4, left: 8 }}
      >
        <CartesianGrid {...GRID_PROPS} />
        <CategoryAxis show={showAxis} label={chart.eixoX} interval={tickInterval} />
        <ValueAxis show={showAxis} label={chart.eixoY} domain={['dataMin - 12', 'dataMax + 12']} />
        <Tooltip
          cursor={{ stroke: CHART_COLORS.grid }}
          content={<ChartTooltipContent />}
          isAnimationActive={false}
        />
        {hasComparison ? (
          <Line
            type="monotone"
            dataKey="comparison"
            stroke={CHART_COLORS.muted}
            strokeWidth={1.5}
            strokeDasharray="4 5"
            dot={false}
            isAnimationActive={false}
          />
        ) : null}
        <Line
          type="monotone"
          dataKey="value"
          stroke={CHART_COLORS.primary}
          strokeWidth={2}
          dot={(props) => (
            <HighlightDot
              {...props}
              highlightIndex={chart.highlightIndex}
              key={`dot-${props.index}`}
            />
          )}
          activeDot={{ r: 4, fill: CHART_COLORS.primary }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function BarVisual({
  chart,
  showAxis,
  tickInterval,
}: {
  chart: SeriesChart;
  showAxis?: boolean;
  tickInterval: CategoryTickInterval;
}) {
  const hasComparison = chart.points.some((point) => point.comparison !== undefined);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={chart.points}
        margin={{ top: 12, right: 8, bottom: showAxis ? 8 : 4, left: 8 }}
        barCategoryGap={hasComparison ? '18%' : '28%'}
        barGap={4}
      >
        <CartesianGrid {...GRID_PROPS} />
        <CategoryAxis show={showAxis} label={chart.eixoX} interval={tickInterval} />
        <ValueAxis show={showAxis} label={chart.eixoY} />
        <Tooltip
          cursor={{ fill: 'var(--muted)' }}
          content={<ChartTooltipContent />}
          isAnimationActive={false}
        />
        {hasComparison ? (
          <>
            <Bar
              dataKey="value"
              fill={CHART_COLORS.primary}
              radius={[4, 4, 4, 4]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="comparison"
              fill={CHART_COLORS.secondary}
              radius={[4, 4, 4, 4]}
              isAnimationActive={false}
            />
          </>
        ) : (
          <Bar dataKey="value" radius={[4, 4, 4, 4]} isAnimationActive={false}>
            {chart.points.map((point, index) => (
              <Cell
                key={point.label}
                fill={
                  index === chart.highlightIndex ? CHART_COLORS.primary : CHART_COLORS.inactiveBar
                }
              />
            ))}
          </Bar>
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}

function AreaVisual({
  chart,
  showAxis,
  tickInterval,
}: {
  chart: SeriesChart;
  showAxis?: boolean;
  tickInterval: CategoryTickInterval;
}) {
  const gradientId = useId();
  const hasComparison = chart.points.some((point) => point.comparison !== undefined);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={chart.points}
        margin={{ top: 12, right: showAxis ? 16 : 8, bottom: showAxis ? 8 : 0, left: 8 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.28} />
            <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CategoryAxis show={showAxis} label={chart.eixoX} interval={tickInterval} />
        <ValueAxis show={showAxis} label={chart.eixoY} domain={[0, 'dataMax + 10']} />
        <Tooltip
          cursor={{ stroke: CHART_COLORS.grid }}
          content={<ChartTooltipContent />}
          isAnimationActive={false}
        />
        {hasComparison ? (
          <Area
            type="monotone"
            dataKey="comparison"
            stroke={CHART_COLORS.secondary}
            strokeWidth={1.5}
            fill="transparent"
            isAnimationActive={false}
          />
        ) : null}
        <Area
          type="monotone"
          dataKey="value"
          stroke={CHART_COLORS.primary}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function DonutVisual({ chart, showCenter }: { chart: DonutChart; showCenter: boolean }) {
  const data = [
    { name: 'value', value: chart.percentage, fill: CHART_COLORS.primary },
    { name: 'rest', value: 100 - chart.percentage, fill: CHART_COLORS.tertiary },
  ];

  return (
    <>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            innerRadius="62%"
            outerRadius="82%"
            startAngle={90}
            endAngle={-270}
            paddingAngle={3}
            cornerRadius={8}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((segment) => (
              <Cell key={segment.name} fill={segment.fill} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      {showCenter ? <span className={styles.donutCenter}>{chart.percentage}%</span> : null}
    </>
  );
}

export function ChartVisual({
  chart,
  showAxis,
  showCenter = true,
  tickInterval,
}: ChartVisualProps) {
  if (chart.kind === 'donut') return <DonutVisual chart={chart} showCenter={showCenter} />;

  const axisVisible = showAxis ?? Boolean(chart.eixoX || chart.eixoY);
  const resolvedTickInterval =
    tickInterval ?? resolveCategoryTickInterval(chart.points.length);

  switch (chart.kind) {
    case 'line':
      return (
        <LineVisual chart={chart} showAxis={axisVisible} tickInterval={resolvedTickInterval} />
      );
    case 'bar':
      return (
        <BarVisual chart={chart} showAxis={axisVisible} tickInterval={resolvedTickInterval} />
      );
    case 'area':
      return (
        <AreaVisual chart={chart} showAxis={axisVisible} tickInterval={resolvedTickInterval} />
      );
  }
}
