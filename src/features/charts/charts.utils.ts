import { formatPessoasSairamNotice, K_ANONIMATO } from '@/features/integration';

import {
  CATEGORY_FILTER_ALL_LABEL,
  CATEGORY_FILTER_SCOPE_ALL,
  COPY_SUFFIX,
  PRESETS_WITHOUT_GROUP_FILTER,
} from './charts.constants';
import { findPlacement, sizeForKind } from './charts.layout';
import type {
  CardDensePeriod,
  DashboardChart,
  DashboardPeriod,
  KpiTrend,
} from './charts.types';

const PERIOD_VALUE_SCALE: Record<DashboardPeriod, number> = {
  last7Days: 0.88,
  last30Days: 1,
  last90Days: 1.14,
  season: 1.22,
  custom: 1.05,
};

export function duplicateChart(chart: DashboardChart, id: string): DashboardChart {
  const size = { w: chart.layout.w, h: chart.layout.h };
  return {
    ...chart,
    id,
    title: `${chart.title}${COPY_SUFFIX}`,
    origin: 'custom',
    isNew: false,
    layout: { ...chart.layout, ...size },
  };
}

export function placeChart(
  charts: DashboardChart[],
  chart: DashboardChart,
  occupied = charts.map((item) => item.layout),
): DashboardChart {
  return {
    ...chart,
    layout: findPlacement(occupied, sizeForKind(chart.kind)),
  };
}

export function insertChart(charts: DashboardChart[], chart: DashboardChart): DashboardChart[] {
  return [placeChart(charts, chart), ...charts];
}

export function insertAfter(
  charts: DashboardChart[],
  targetId: string,
  chart: DashboardChart,
): DashboardChart[] {
  const placed = placeChart(charts, chart);
  const index = charts.findIndex((item) => item.id === targetId);
  if (index === -1) return [...charts, placed];
  return [...charts.slice(0, index + 1), placed, ...charts.slice(index + 1)];
}

export function renameChart(
  charts: DashboardChart[],
  chartId: string,
  title: string,
): DashboardChart[] {
  const nextTitle = title.trim();
  if (!nextTitle) return charts;
  return charts.map((chart) => (chart.id === chartId ? { ...chart, title: nextTitle } : chart));
}

export function clearNewFlag(charts: DashboardChart[], chartId?: string): DashboardChart[] {
  return charts.map((chart) => {
    if (!chart.isNew) return chart;
    if (chartId && chart.id !== chartId) return chart;
    return { ...chart, isNew: false };
  });
}

export function removeChart(
  charts: DashboardChart[],
  chartId: string,
): { charts: DashboardChart[]; removed: DashboardChart | null; index: number } {
  const index = charts.findIndex((item) => item.id === chartId);
  if (index === -1) return { charts, removed: null, index };
  return {
    charts: [...charts.slice(0, index), ...charts.slice(index + 1)],
    removed: charts[index],
    index,
  };
}

export function restoreChart(
  charts: DashboardChart[],
  chart: DashboardChart,
  index: number,
): DashboardChart[] {
  if (charts.some((item) => item.id === chart.id)) return charts;
  const safeIndex = Math.min(Math.max(index, 0), charts.length);
  return [...charts.slice(0, safeIndex), chart, ...charts.slice(safeIndex)];
}

function scaleNumber(value: number, scale: number): number {
  return Math.round(value * scale);
}

function scaleLabeledValue(value: string, scale: number): string {
  const match = value.match(/^(-?\d+)(.*)$/);
  if (!match) return value;
  return `${scaleNumber(Number(match[1]), scale)}${match[2]}`;
}

function trendFromCaption(caption: string): KpiTrend {
  if (caption.startsWith('+')) return 'up';
  if (caption.startsWith('-')) return 'down';
  return 'flat';
}

function isScaleOnlyKind(chart: DashboardChart): boolean {
  return (
    chart.kind === 'alert_queue' ||
    chart.kind === 'compliance' ||
    chart.kind === 'retrato' ||
    chart.kind === 'semaforo' ||
    chart.kind === 'engagement'
  );
}

function scaleChartValues(chart: DashboardChart, scale: number): DashboardChart {
  if (scale === 1 || isScaleOnlyKind(chart)) return chart;

  if (chart.kind === 'kpi') {
    const caption = scaleLabeledValue(chart.caption, scale);
    return {
      ...chart,
      value: scaleLabeledValue(chart.value, scale),
      caption,
      trend: trendFromCaption(caption),
    };
  }

  if (chart.kind === 'donut') {
    return {
      ...chart,
      percentage: Math.min(100, Math.max(0, scaleNumber(chart.percentage, scale))),
    };
  }

  if (chart.kind !== 'line' && chart.kind !== 'bar' && chart.kind !== 'area') return chart;

  return {
    ...chart,
    points: chart.points.map((point) => ({
      ...point,
      value: scaleNumber(point.value, scale),
      comparison: point.comparison === undefined ? undefined : scaleNumber(point.comparison, scale),
    })),
  };
}

export function densePeriodToDashboard(period: CardDensePeriod): DashboardPeriod {
  if (period === '7d') return 'last7Days';
  if (period === '90d') return 'last90Days';
  if (period === 'all') return 'season';
  return 'last30Days';
}

export function agrupamentoHintForDensePeriod(period: CardDensePeriod): string | undefined {
  if (period === '90d' || period === 'all') return 'agrupado por semana';
  return undefined;
}

export function setChartDensePeriod(
  charts: DashboardChart[],
  chartId: string,
  densePeriod: CardDensePeriod,
): DashboardChart[] {
  return charts.map((chart) => {
    if (chart.id !== chartId) return chart;
    return {
      ...chart,
      densePeriod,
      usaPeriodoGlobal: false,
      agrupamentoHint: agrupamentoHintForDensePeriod(densePeriod),
    };
  });
}

export function applyPeriodToChart(chart: DashboardChart, period: DashboardPeriod): DashboardChart {
  const scaled = scaleChartValues(chart, PERIOD_VALUE_SCALE[period]);
  if (period !== 'last7Days') return scaled;
  if (scaled.kind !== 'line' && scaled.kind !== 'bar' && scaled.kind !== 'area') return scaled;
  return { ...scaled, points: scaled.points.slice(0, 7) };
}

export function applyPeriodToCharts(
  charts: DashboardChart[],
  period: DashboardPeriod,
): DashboardChart[] {
  return charts.map((chart) => {
    if (chart.densePeriod !== undefined) {
      return applyPeriodToChart(chart, densePeriodToDashboard(chart.densePeriod));
    }
    if (chart.usaPeriodoGlobal === false) return chart;
    return applyPeriodToChart(chart, period);
  });
}

export function acceptsGroupFilter(chart: DashboardChart): boolean {
  if (!chart.presetId) return true;
  return !PRESETS_WITHOUT_GROUP_FILTER.includes(chart.presetId);
}

function groupScale(groups: string[]): number {
  const seed = [...groups].sort().join('|');
  const hash = [...seed].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 997, 7);
  return 0.72 + (hash % 40) / 100;
}

export function applyGroupsToChart(chart: DashboardChart, groups: string[]): DashboardChart {
  if (groups.length === 0) return chart.groupScope ? { ...chart, groupScope: undefined } : chart;
  if (!acceptsGroupFilter(chart)) return { ...chart, groupScope: CATEGORY_FILTER_SCOPE_ALL };
  return { ...scaleChartValues(chart, groupScale(groups)), groupScope: groups.join(', ') };
}

export function applyGroupsToCharts(charts: DashboardChart[], groups: string[]): DashboardChart[] {
  return charts.map((chart) => applyGroupsToChart(chart, groups));
}

/** Conta atletas no recorte do filtro de categorias (vazio = elenco todo). */
export function countAthletesInGroups(
  athletes: ReadonlyArray<{ categoria: string }>,
  groups: readonly string[],
): number {
  if (groups.length === 0) return athletes.length;
  const selected = new Set(groups);
  return athletes.filter((athlete) => selected.has(athlete.categoria)).length;
}

/**
 * Após vinculo.revogado: aviso “N pessoa(s) saiu/saíram do grupo” e vazio k&lt;5 nos agregados.
 */
export function applyVinculoRevogadoEffects(
  charts: DashboardChart[],
  options: { departedCount: number; activeCount: number },
): DashboardChart[] {
  const notice = formatPessoasSairamNotice(options.departedCount);
  const belowK = options.activeCount > 0 && options.activeCount < K_ANONIMATO;

  return charts.map((chart) => {
    if (!acceptsGroupFilter(chart) || chart.kind === 'alert_queue') {
      return chart;
    }

    const footerMeta = {
      ...chart.footerMeta,
      n: options.activeCount,
      notices: [notice, chart.footerMeta?.notices].filter(Boolean).join(' · ') || undefined,
    };

    if (belowK) {
      return { ...chart, status: 'K_ANONIMATO', footerMeta };
    }

    if (!notice) return chart.footerMeta?.n === options.activeCount ? chart : { ...chart, footerMeta };
    return { ...chart, footerMeta };
  });
}

export function categoryFilterLabel(groups: string[]): string {
  if (groups.length === 0) return CATEGORY_FILTER_ALL_LABEL;
  if (groups.length === 1) return groups[0];
  return `${groups.length} categorias`;
}
