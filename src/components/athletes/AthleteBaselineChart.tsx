import { useMemo } from 'react';
import { Info } from 'lucide-react';
import {
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { ChartTooltipContent } from '@/components/charts/ChartTooltip';
import {
  Tooltip as UiTooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { translateZPhrase } from '@/features/athletes/athletes.resumo';
import {
  computeBaselineBand,
  formatBaselineHighlight,
  formatZ,
} from '@/features/athletes/athletes.utils';
import { CHART_COLORS } from '@/features/charts/charts.constants';

import { athleteCardsStyles as styles } from './AthleteCards.styles';
import type { AthleteBaselineChartProps } from './AthleteCards.types';

const AXIS_TICK = { fill: CHART_COLORS.axis, fontSize: 11 } as const;

export function AthleteBaselineChart({ baseline }: AthleteBaselineChartProps) {
  const { serie, diasAbaixo, inicioLabel } = baseline;
  const band = useMemo(() => computeBaselineBand(serie, diasAbaixo), [serie, diasAbaixo]);
  const data = useMemo(
    () =>
      serie.map((value, index) => ({
        index,
        value,
        abaixo: diasAbaixo > 0 && index >= serie.length - diasAbaixo,
      })),
    [serie, diasAbaixo],
  );

  if (!band) return null;

  const min = Math.min(...serie, band.inferior);
  const max = Math.max(...serie, band.superior);

  return (
    <>
      <div className={styles.chartArea}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <XAxis dataKey="index" type="number" domain={[0, serie.length - 1]} hide />
            <YAxis
              domain={[Math.floor(min - 2), Math.ceil(max + 2)]}
              ticks={[Math.round(band.inferior), Math.round(band.superior)]}
              width={28}
              axisLine={false}
              tickLine={false}
              tick={AXIS_TICK}
            />
            <ReferenceArea
              y1={band.inferior}
              y2={band.superior}
              fill="var(--mint)"
              fillOpacity={0.12}
              stroke="none"
            />
            <ReferenceLine
              y={band.media}
              stroke={CHART_COLORS.muted}
              strokeDasharray="3 4"
              strokeOpacity={0.6}
            />
            {diasAbaixo > 0 ? (
              <ReferenceArea
                x1={serie.length - diasAbaixo - 0.5}
                x2={serie.length - 1}
                fill="var(--alert-blue)"
                fillOpacity={0.14}
                stroke="none"
              />
            ) : null}
            <Tooltip
              cursor={{ stroke: CHART_COLORS.grid }}
              content={<ChartTooltipContent />}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="value"
              name="Composto"
              stroke="var(--foreground)"
              strokeWidth={1.75}
              dot={({ cx, cy, payload, index }) => (
                <circle
                  key={`dot-${index}`}
                  cx={cx}
                  cy={cy}
                  r={2.5}
                  fill={payload.abaixo ? 'var(--alert-blue)' : 'var(--foreground)'}
                />
              )}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className={styles.caption}>
        <span>{inicioLabel}</span>
        {diasAbaixo > 0 ? (
          <span className={styles.captionHighlight}>
            {formatBaselineHighlight(diasAbaixo, band.z)}
            <TooltipProvider>
              <UiTooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="ml-1.5 inline-flex items-center gap-1 align-middle text-[11px] text-muted-foreground underline"
                    aria-label="O que é o z da linha de base"
                  >
                    <Info className="size-3" aria-hidden />
                    o que é isso?
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs text-left">
                  z {formatZ(band.z)} significa “{translateZPhrase(band.z)}” em relação ao normal
                  dele (últimas respostas válidas).
                </TooltipContent>
              </UiTooltip>
            </TooltipProvider>
          </span>
        ) : (
          <span>Dentro do habitual</span>
        )}
      </div>
    </>
  );
}
