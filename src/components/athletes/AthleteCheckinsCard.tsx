import { useState } from 'react';
import { ChevronRight } from 'lucide-react';

import { ChartCardFrame } from '@/components/charts/ChartCardFrame';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import {
  BASELINE_MIN_CHECKINS,
  BASELINE_WINDOW_DAYS,
  CHECKIN_FOOTER_COPY,
} from '@/features/athletes/athletes.constants';
import { checkinTabLabel } from '@/features/athletes/athletes.utils';
import { CHART_ORIGIN_LABELS } from '@/features/charts/charts.constants';

import { AthleteBaselineChart } from './AthleteBaselineChart';
import { AthleteCardMenu } from './AthleteCardMenu';
import { athleteCardsStyles as styles, athleteTabVariants } from './AthleteCards.styles';
import type { AthleteCardMenuItem, AthleteCheckinsCardProps } from './AthleteCards.types';
import { AthleteCheckinSeriesChart } from './AthleteCheckinSeriesChart';

const TITLE = 'Check-ins';
const STANDARD_TAB_ID = 'padrao';

export function AthleteCheckinsCard({
  baseline,
  prescricao,
  checkins,
  onOpenCharts,
  onPrescribe,
}: AthleteCheckinsCardProps) {
  const [activeId, setActiveId] = useState(STANDARD_TAB_ID);

  const tabs = [
    {
      id: STANDARD_TAB_ID,
      label: `Bem-estar (padrão) · diário · ${BASELINE_WINDOW_DAYS} dias`,
    },
    ...checkins.map((series) => ({ id: series.id, label: checkinTabLabel(series) })),
  ];
  const activeSeries = checkins.find((series) => series.id === activeId);

  const menuItems: AthleteCardMenuItem[] = [
    ...(prescricao
      ? []
      : [{ id: 'prescrever', label: 'Prescrever check-in', onSelect: onPrescribe }]),
    { id: 'graficos', label: 'Abrir nos Gráficos', onSelect: onOpenCharts },
  ];
  const menuCaption = prescricao
    ? `Prescrição ativa · ${prescricao.diasRestantes} dias restantes · adesão ${prescricao.adesaoPct}%`
    : undefined;

  return (
    <ChartCardFrame
      title={TITLE}
      tag={<Tag>{CHART_ORIGIN_LABELS.preset}</Tag>}
      menu={<AthleteCardMenu cardTitle={TITLE} caption={menuCaption} items={menuItems} />}
      className={styles.cardShort}
      bodyClassName={styles.body}
      footer={
        <div className={styles.footerRow}>
          <span className={styles.footerCopy}>{CHECKIN_FOOTER_COPY}</span>
          <button type="button" className={styles.footerLink} onClick={onOpenCharts}>
            Abrir nos Gráficos
            <ChevronRight aria-hidden />
          </button>
        </div>
      }
      footerClassName="p-0"
    >
      <div className={styles.tabs} role="tablist" aria-label="Check-ins do atleta">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeId === tab.id}
            className={athleteTabVariants({ active: activeId === tab.id })}
            onClick={() => setActiveId(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {activeSeries ? (
        <AthleteCheckinSeriesChart key={activeSeries.id} series={activeSeries} />
      ) : baseline.ready ? (
        <AthleteBaselineChart baseline={baseline} />
      ) : (
        <div className="flex flex-col items-start gap-3 pt-2">
          <p className={styles.emptyText}>
            Mínimo de {BASELINE_MIN_CHECKINS} check-ins para a linha de base (tem{' '}
            {baseline.checkinsCount}).
          </p>
          {prescricao ? null : (
            <Button variant="ghost" size="sm" onClick={onPrescribe}>
              Prescrever check-in
            </Button>
          )}
        </div>
      )}
    </ChartCardFrame>
  );
}
