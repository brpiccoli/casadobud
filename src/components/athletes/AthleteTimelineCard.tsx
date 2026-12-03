import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { ChartCardFrame } from '@/components/charts/ChartCardFrame';
import { ChartTooltipContent } from '@/components/charts/ChartTooltip';
import { Tag } from '@/components/ui/tag';
import { CHART_ORIGIN_LABELS, CHART_COLORS } from '@/features/charts/charts.constants';
import { PHQ9_SEVERITY_BANDS } from '@/features/athletes/athletes.constants';

import { AthleteCardMenu } from './AthleteCardMenu';
import { athleteCardsStyles as styles } from './AthleteCards.styles';
import type { AthleteTimelineCardProps } from './AthleteCards.types';

const TITLE = 'Linha do tempo clínica · PHQ-9 e GAD-7 por janela';

const BAND_FILL = {
  low: { color: 'var(--mint)', opacity: 0.1 },
  mild: { color: 'var(--alert-amber)', opacity: 0.08 },
  mid: { color: 'var(--alert-amber)', opacity: 0.16 },
  high: { color: 'var(--alert-red)', opacity: 0.14 },
  severe: { color: 'var(--alert-red)', opacity: 0.24 },
} as const;

const AXIS_TICK = { fill: CHART_COLORS.axis, fontSize: 11 } as const;

export function AthleteTimelineCard({ points, menuItems }: AthleteTimelineCardProps) {
  return (
    <ChartCardFrame
      title={TITLE}
      tag={<Tag>{CHART_ORIGIN_LABELS.preset}</Tag>}
      menu={<AthleteCardMenu cardTitle={TITLE} items={menuItems} />}
      footer="Escores oficiais por instrumento"
      className={styles.card}
      bodyClassName={styles.body}
    >
      {points.length === 0 ? (
        <p className={styles.emptyText}>Primeira pesquisa pendente.</p>
      ) : (
        <>
          <div className={styles.chartArea}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
                {PHQ9_SEVERITY_BANDS.map((band) => (
                  <ReferenceArea
                    key={`${band.from}-${band.to}`}
                    y1={band.from}
                    y2={band.to}
                    fill={BAND_FILL[band.tone].color}
                    fillOpacity={BAND_FILL[band.tone].opacity}
                    stroke="none"
                    ifOverflow="hidden"
                  />
                ))}
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={AXIS_TICK}
                  interval={0}
                  padding={{ left: 24, right: 24 }}
                />
                <YAxis
                  domain={[0, 27]}
                  ticks={[0, 10, 20, 27]}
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
                  dataKey="gad7"
                  name="GAD-7"
                  stroke={CHART_COLORS.muted}
                  strokeWidth={1.5}
                  strokeDasharray="4 5"
                  dot={{ r: 3, fill: CHART_COLORS.muted, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="phq9"
                  name="PHQ-9"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: CHART_COLORS.primary, strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: CHART_COLORS.primary }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={`${styles.legendLine} bg-chart-1`} aria-hidden />
              PHQ-9
            </span>
            <span className={styles.legendItem}>
              <span className={`${styles.legendDashed} border-chart-4`} aria-hidden />
              GAD-7
            </span>
            <span className={styles.legendItem}>
              <span className={styles.legendBand} aria-hidden />
              bandas de severidade SMHAT2
            </span>
          </div>
        </>
      )}
    </ChartCardFrame>
  );
}
