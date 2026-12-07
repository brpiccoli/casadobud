import { ChartCardFrame } from '@/components/charts/ChartCardFrame';
import { Tag } from '@/components/ui/tag';
import {
  INTERVENTIONS_CARD_TITLE,
  INTERVENTIONS_EMPTY_COPY,
  INTERVENTIONS_FOOTER_COPY,
} from '@/features/athletes/athletes.constants';
import {
  alertLevelLabel,
  formatInterventionTitle,
  interventionDetail,
  interventionDotTone,
} from '@/features/athletes/athletes.utils';
import { CHART_ORIGIN_LABELS } from '@/features/charts/charts.constants';
import { formatReabertoChip } from '@/features/scores';

import { athleteCardsStyles as styles, athleteDotVariants } from './AthleteCards.styles';
import type { AthleteInterventionsCardProps } from './AthleteCards.types';

export function AthleteInterventionsCard({
  intervencoes,
  alertasAbertos = [],
  now,
  onRegistrarIntervencao,
}: AthleteInterventionsCardProps) {
  const empty = alertasAbertos.length === 0 && intervencoes.length === 0;

  return (
    <ChartCardFrame
      title={INTERVENTIONS_CARD_TITLE}
      tag={<Tag>{CHART_ORIGIN_LABELS.preset}</Tag>}
      footer={INTERVENTIONS_FOOTER_COPY}
      className={styles.cardShort}
      bodyClassName="min-h-48 overflow-y-auto @3xl/main:min-h-0"
    >
      {empty ? (
        <p className={styles.emptyText}>{INTERVENTIONS_EMPTY_COPY}</p>
      ) : (
        <ul className={styles.list}>
          {alertasAbertos.map((alerta) => {
            const chip = formatReabertoChip(alerta.reaberturaN ?? 0);
            return (
              <li key={`alerta-${alerta.id}`} className={styles.row}>
                <span
                  className={athleteDotVariants({
                    tone:
                      alerta.nivel === 'vermelho' || alerta.nivel === 'vermelho_urgente'
                        ? 'red'
                        : alerta.nivel === 'ambar'
                          ? 'amber'
                          : alerta.nivel === 'azul'
                            ? 'blue'
                            : 'gray',
                  })}
                  aria-hidden
                />
                <div className={styles.rowText}>
                  <p className={styles.rowTitle}>
                    Alerta {alertLevelLabel(alerta.nivel)}
                    {chip ? ` · ${chip}` : null}
                  </p>
                  <p className={styles.rowDetail}>
                    {alerta.origemLabel}
                    {alerta.slaLabel ? ` · ${alerta.slaLabel}` : null}
                  </p>
                  {alerta.encerramentoAnterior ? (
                    <p className={styles.rowDetail}>
                      reaberto após {alerta.encerramentoAnterior.forma.toLowerCase()} ·{' '}
                      {alerta.encerramentoAnterior.dataLabel}
                    </p>
                  ) : null}
                  {onRegistrarIntervencao ? (
                    <button
                      type="button"
                      className="mt-1 text-meta text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                      onClick={onRegistrarIntervencao}
                    >
                      Registrar intervenção
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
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
