import { ArrowDown, ArrowUp, ChartColumn } from 'lucide-react';

import { ChartCardFrame } from '@/components/charts/ChartCardFrame';
import { ChartCardMenu } from '@/components/charts/ChartCardMenu';
import { chartCardStyles, kpiTrendVariants } from '@/components/charts/ChartCard.styles';
import { ChartVisual } from '@/components/charts/ChartVisual';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { CHAT_GRAPH_TAG, CHAT_OPEN_IN_CHARTS, CHAT_SAVE_GRAPH } from '@/features/chat/chat.constants';
import { cn } from '@/lib/utils';

import { chatInlineChartStyles as styles } from './ChatInlineChart.styles';
import type { ChatInlineChartProps } from './ChatInlineChart.types';

export function ChatInlineChart({
  chart,
  versionLabel = 'v1',
  onOpen,
  onSave,
  onAction,
}: ChatInlineChartProps) {
  const menu = (
    <ChartCardMenu chartTitle={chart.title} onAction={onAction} allowDuplicate={false} />
  );
  const footer = (
    <>
      <div className={styles.actions}>
        <Button variant="accent" size="sm" onClick={onOpen}>
          <ChartColumn />
          {CHAT_OPEN_IN_CHARTS}
        </Button>
        {onSave ? (
          <Button variant="ghost" size="sm" onClick={onSave}>
            {CHAT_SAVE_GRAPH}
          </Button>
        ) : null}
      </div>
      <p className={styles.notice}>{chart.footer}</p>
    </>
  );

  const tag = (
    <div className={styles.tags}>
      <Tag>{CHAT_GRAPH_TAG}</Tag>
      <Tag tone="neutral">{versionLabel}</Tag>
    </div>
  );

  if (chart.kind === 'kpi') {
    const TrendIcon = chart.trend === 'down' ? ArrowDown : ArrowUp;

    return (
      <ChartCardFrame
        className={styles.kpiCard}
        title={chart.title}
        tag={tag}
        menu={menu}
        footer={footer}
        footerClassName={styles.footer}
      >
        <p className={chartCardStyles.kpiValue}>{chart.value}</p>
        <p className={cn(chartCardStyles.kpiCaption, kpiTrendVariants({ trend: chart.trend }))}>
          {chart.trend === 'flat' ? null : <TrendIcon className="size-3.5" aria-hidden />}
          {chart.caption}
        </p>
      </ChartCardFrame>
    );
  }

  if (
    chart.kind !== 'line' &&
    chart.kind !== 'bar' &&
    chart.kind !== 'area' &&
    chart.kind !== 'donut'
  ) {
    return (
      <ChartCardFrame
        className={styles.card}
        bodyClassName={styles.body}
        title={chart.title}
        tag={tag}
        menu={menu}
        footer={footer}
        footerClassName={styles.footer}
      >
        <p className="text-ui-sm text-muted-foreground">Prévia indisponível neste tipo de card.</p>
      </ChartCardFrame>
    );
  }

  return (
    <ChartCardFrame
      className={styles.card}
      bodyClassName={styles.body}
      title={chart.title}
      tag={tag}
      menu={menu}
      footer={footer}
      footerClassName={styles.footer}
    >
      <ChartVisual chart={chart} />
    </ChartCardFrame>
  );
}
