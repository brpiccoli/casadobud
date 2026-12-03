import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

import { ChartCardFrame } from '@/components/charts/ChartCardFrame';
import { ChartTooltipContent } from '@/components/charts/ChartTooltip';
import { Tag } from '@/components/ui/tag';
import { CHART_COLORS, CHART_ORIGIN_LABELS } from '@/features/charts/charts.constants';

import { AthleteCardMenu } from './AthleteCardMenu';
import { athleteCardsStyles as styles } from './AthleteCards.styles';
import type { AthleteRadarCardProps } from './AthleteCards.types';

const TITLE = 'Radar dos 7 domínios';

export function AthleteRadarCard({ radar, menuItems }: AthleteRadarCardProps) {
  const maxValue = Math.max(100, ...radar.flatMap((row) => [row.atual, row.anterior]));

  return (
    <ChartCardFrame
      title={TITLE}
      tag={<Tag>{CHART_ORIGIN_LABELS.preset}</Tag>}
      menu={<AthleteCardMenu cardTitle={TITLE} items={menuItems} />}
      footer="Última janela (cheio) vs. anterior (tracejado) · % do corte"
      className={styles.card}
      bodyClassName={styles.body}
    >
      {radar.length === 0 ? (
        <p className={styles.emptyText}>Primeira pesquisa pendente.</p>
      ) : (
        <div className={styles.chartArea}>
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart
              data={radar}
              outerRadius="68%"
              margin={{ top: 4, right: 8, bottom: 4, left: 8 }}
            >
              <PolarGrid stroke={CHART_COLORS.grid} />
              <PolarAngleAxis dataKey="dominio" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, maxValue]} tick={false} axisLine={false} />
              <Tooltip content={<ChartTooltipContent />} isAnimationActive={false} />
              <Radar
                name="Janela anterior"
                dataKey="anterior"
                stroke={CHART_COLORS.muted}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                fill="none"
                isAnimationActive={false}
              />
              <Radar
                name="Última janela"
                dataKey="atual"
                stroke={CHART_COLORS.primary}
                strokeWidth={2}
                fill={CHART_COLORS.primary}
                fillOpacity={0.22}
                isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCardFrame>
  );
}
