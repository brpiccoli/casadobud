import { ChartCardFrame } from '@/components/charts/ChartCardFrame';
import { Tag } from '@/components/ui/tag';
import {
  INTERVENTIONS_EMPTY_COPY,
  INTERVENTIONS_FOOTER_COPY,
} from '@/features/athletes/athletes.constants';
import {
  formatInterventionTitle,
  interventionDetail,
  interventionDotTone,
} from '@/features/athletes/athletes.utils';
import { CHART_ORIGIN_LABELS } from '@/features/charts/charts.constants';

import { athleteCardsStyles as styles, athleteDotVariants } from './AthleteCards.styles';
import type { AthleteInterventionsCardProps } from './AthleteCards.types';

export function AthleteInterventionsCard({ intervencoes, now }: AthleteInterventionsCardProps) {
  return (
    <ChartCardFrame
      title="Intervenções"
      tag={<Tag>{CHART_ORIGIN_LABELS.preset}</Tag>}
      footer={INTERVENTIONS_FOOTER_COPY}
      className={styles.cardShort}
      bodyClassName="min-h-48 overflow-y-auto @3xl/main:min-h-0"
    >
      {intervencoes.length === 0 ? (
        <p className={styles.emptyText}>{INTERVENTIONS_EMPTY_COPY}</p>
      ) : (
        <ul className={styles.list}>
          {intervencoes.map((intervention) => (
            <li key={intervention.id} className={styles.row}>
              <span
                className={athleteDotVariants({ tone: interventionDotTone(intervention) })}
                aria-hidden
              />
              <div className={styles.rowText}>
                <p className={styles.rowTitle}>{formatInterventionTitle(intervention, now)}</p>
                <p className={styles.rowDetail}>{interventionDetail(intervention)}</p>
                {intervention.nota ? <p className={styles.rowNote}>“{intervention.nota}”</p> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </ChartCardFrame>
  );
}
