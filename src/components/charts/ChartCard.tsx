import { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Tag } from '@/components/ui/tag';
import { Button } from '@/components/ui/button';
import {
  CHART_CARD_STATUS_COPY,
  CHART_ORIGIN_LABELS,
  CHART_ORIGIN_TAG_TONES,
  NEW_CHART_FOOTER,
  NEW_CHART_TAG,
} from '@/features/charts/charts.constants';
import { withChartDensity } from '@/features/charts/densidade';
import { K_ANONIMATO } from '@/features/integration';
import { cn } from '@/lib/utils';

import { ChartBarsAllCategoriesDialog } from './ChartBarsAllCategoriesDialog';
import { ChartCardFrame } from './ChartCardFrame';
import { ChartCardMenu } from './ChartCardMenu';
import { ChartComplianceJanela } from './ChartComplianceJanela';
import { ChartEngajamento } from './ChartEngajamento';
import { ChartFilaAlertas } from './ChartFilaAlertas';
import { ChartRetratoGrupo } from './ChartRetratoGrupo';
import { ChartSemaforoBemestar } from './ChartSemaforoBemestar';
import { chartCardStyles as styles, kpiTrendVariants } from './ChartCard.styles';
import type { ChartCardProps } from './ChartCard.types';
import { ChartVisual } from './ChartVisual';

function formatKNotice(kHidden?: number): string | undefined {
  if (!kHidden || kHidden <= 0) return undefined;
  return `${kHidden} ponto${kHidden === 1 ? '' : 's'} oculto${kHidden === 1 ? '' : 's'} para proteger o anonimato`;
}

export function ChartCard({
  chart: sourceChart,
  onAction,
  className,
  editing = false,
  highlighted = false,
  selected = false,
  dragging = false,
  onSelect,
  onMovePointerDown,
  onResizePointerDown,
  showAxis,
  onRetry,
  hideMenu = false,
  onAlertOpen,
  onPrescribeCheckin,
  onLocalPeriodChange,
}: ChartCardProps) {
  const [allCategoriesOpen, setAllCategoriesOpen] = useState(false);
  const chart = withChartDensity(sourceChart, sourceChart.periodoLocal ?? 'tudo');
  const showNew = Boolean(chart.isNew);
  const tagLabel = showNew ? NEW_CHART_TAG : CHART_ORIGIN_LABELS[chart.origin];
  const tagTone =
    showNew || chart.origin === 'custom' ? 'accent' : CHART_ORIGIN_TAG_TONES[chart.origin];
  const footer = showNew ? NEW_CHART_FOOTER : chart.footer;
  const showTag = showNew || chart.kind !== 'kpi' || chart.origin === 'padrao';
  const status = chart.status ?? 'ok';
  const statusCopy = status === 'ok' ? null : CHART_CARD_STATUS_COPY[status];
  const isClinical =
    chart.kind === 'alert_queue' ||
    chart.kind === 'compliance' ||
    chart.kind === 'retrato' ||
    chart.kind === 'semaforo' ||
    chart.kind === 'engagement';

  const sourceMeta = chart.footerMeta;
  const activeN = typeof sourceMeta?.n === 'number' ? sourceMeta.n : undefined;
  const humanNotice =
    sourceMeta?.notices ??
    (!isClinical ? formatKNotice(sourceMeta?.kHidden) : undefined);

  // Clinical cards: human notices/period only — never expose technical n= in the footer.
  const footerMeta = !sourceMeta
    ? undefined
    : isClinical
      ? humanNotice || sourceMeta.period
        ? { period: sourceMeta.period, notices: humanNotice }
        : undefined
      : {
          ...sourceMeta,
          notices: humanNotice,
        };

  const overflowPoints = chart.kind === 'bar' ? chart.overflowPoints : undefined;
  const showVerTodos =
    chart.kind === 'bar' &&
    Boolean(overflowPoints && overflowPoints.length > chart.points.length);

  const menu =
    hideMenu || editing ? null : (
      <ChartCardMenu
        chartTitle={chart.title}
        onAction={(action) => onAction(action, sourceChart)}
        showRemoveTrilha={status === 'TRILHA_INDISPONIVEL'}
      />
    );

  const dragHandle = editing ? (
    <Button
      variant="quiet"
      size="icon-xs"
      className={styles.dragHandle}
      aria-label={`Mover ${chart.title}`}
      onPointerDown={onMovePointerDown}
      onClick={(event) => event.stopPropagation()}
    >
      <GripVertical />
    </Button>
  ) : null;

  const resizeHandle = editing ? (
    <>
      <button
        type="button"
        className={styles.resizeEdgeX}
        aria-label={`Ajustar largura de ${chart.title}`}
        onPointerDown={(event) => onResizePointerDown?.(event, 'x')}
        onClick={(event) => event.stopPropagation()}
      />
      <button
        type="button"
        className={styles.resizeEdgeY}
        aria-label={`Ajustar altura de ${chart.title}`}
        onPointerDown={(event) => onResizePointerDown?.(event, 'y')}
        onClick={(event) => event.stopPropagation()}
      />
      <button
        type="button"
        className={styles.resizeHandle}
        aria-label={`Redimensionar ${chart.title}`}
        onPointerDown={(event) => onResizePointerDown?.(event, 'xy')}
        onClick={(event) => event.stopPropagation()}
      />
    </>
  ) : null;

  const frameProps = {
    className,
    title: chart.title,
    tag: showTag ? <Tag tone={tagTone}>{tagLabel}</Tag> : null,
    menu,
    editing,
    highlighted,
    selected,
    dragging,
    dragHandle,
    resizeHandle,
    onSelect,
    scopeLabel: chart.groupScope,
    footerMeta,
    footer: footerMeta ? undefined : footer,
    showLocalPeriod: Boolean(chart.showLocalPeriod),
    localPeriod: chart.periodoLocal,
    onLocalPeriodChange,
  };

  if (status === 'ERRO') {
    return (
      <ChartCardFrame {...frameProps} bodyClassName="flex items-center justify-center">
        <ErrorState
          title={statusCopy?.title}
          description={statusCopy?.description}
          onRetry={onRetry}
          className="border-0 bg-transparent p-0"
        />
      </ChartCardFrame>
    );
  }

  const kFullyBlocked =
    status === 'K_ANONIMATO' && activeN !== undefined && activeN < K_ANONIMATO;

  if (statusCopy && (status !== 'K_ANONIMATO' || kFullyBlocked)) {
    const description = [statusCopy.description, kFullyBlocked ? humanNotice : null]
      .filter(Boolean)
      .join(' ');
    return (
      <ChartCardFrame {...frameProps} bodyClassName="flex items-center justify-center">
        <EmptyState
          title={statusCopy.title}
          description={description}
          className="border-0 bg-transparent py-4"
          action={
            status === 'TRILHA_INDISPONIVEL' ? (
              <Button variant="ghost" size="sm" onClick={() => onAction('delete', sourceChart)}>
                Remover do dashboard
              </Button>
            ) : undefined
          }
        />
      </ChartCardFrame>
    );
  }

  if (chart.kind === 'kpi') {
    const TrendIcon = chart.trend === 'down' ? ArrowDown : ArrowUp;

    return (
      <ChartCardFrame {...frameProps}>
        <p className={styles.kpiValue}>{chart.value}</p>
        <p className={cn(styles.kpiCaption, kpiTrendVariants({ trend: chart.trend }))}>
          {chart.trend === 'flat' ? null : <TrendIcon className="size-3.5" aria-hidden />}
          {chart.caption}
        </p>
      </ChartCardFrame>
    );
  }

  if (chart.kind === 'alert_queue') {
    return (
      <ChartCardFrame {...frameProps} footer={footer}>
        <ChartFilaAlertas items={chart.items} onOpen={onAlertOpen} />
      </ChartCardFrame>
    );
  }

  if (chart.kind === 'compliance') {
    return (
      <ChartCardFrame {...frameProps} footer={footer}>
        <ChartComplianceJanela
          percentage={chart.percentage}
          pendentesLabel={chart.pendentesLabel}
          pendentes={chart.pendentes}
          janelaAviso={chart.janelaAviso}
        />
      </ChartCardFrame>
    );
  }

  if (chart.kind === 'retrato') {
    return (
      <ChartCardFrame {...frameProps} footer={footer}>
        <ChartRetratoGrupo domains={chart.domains} />
      </ChartCardFrame>
    );
  }

  if (chart.kind === 'semaforo') {
    return (
      <ChartCardFrame {...frameProps} footer={footer}>
        <ChartSemaforoBemestar
          dayLabels={chart.dayLabels}
          rows={chart.rows}
          prescribeLabel={chart.prescribeLabel}
          onPrescribe={onPrescribeCheckin}
        />
      </ChartCardFrame>
    );
  }

  if (chart.kind === 'engagement') {
    return (
      <ChartCardFrame {...frameProps} footer={footer}>
        <ChartEngajamento
          checkinPct={chart.checkinPct}
          checkinCaption={chart.checkinCaption}
          checkinTrend={chart.checkinTrend}
          pesquisaPct={chart.pesquisaPct}
          pesquisaCaption={chart.pesquisaCaption}
          sparkline={chart.sparkline}
          sparklineCaption={chart.sparklineCaption}
        />
      </ChartCardFrame>
    );
  }

  return (
    <>
      <ChartCardFrame {...frameProps}>
        {status === 'K_ANONIMATO' && footerMeta?.notices ? (
          <p className="mb-2 text-meta text-muted-foreground">{footerMeta.notices}</p>
        ) : null}
        {chart.kind !== 'donut' && chart.legend ? (
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={cn(styles.legendDot, 'bg-chart-1')} aria-hidden />
              {chart.legend.value}
            </span>
            {chart.legend.comparison ? (
              <span className={styles.legendItem}>
                <span className={cn(styles.legendDot, 'bg-chart-2')} aria-hidden />
                {chart.legend.comparison}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className={styles.plot}>
          <ChartVisual chart={chart} showAxis={showAxis} />
        </div>
        {showVerTodos && overflowPoints ? (
          <button
            type="button"
            className={styles.verTodos}
            onClick={(event) => {
              event.stopPropagation();
              setAllCategoriesOpen(true);
            }}
          >
            Ver todos ({overflowPoints.length})
          </button>
        ) : null}
      </ChartCardFrame>
      {overflowPoints ? (
        <ChartBarsAllCategoriesDialog
          open={allCategoriesOpen}
          title={chart.title}
          points={overflowPoints}
          onOpenChange={setAllCategoriesOpen}
        />
      ) : null}
    </>
  );
}
