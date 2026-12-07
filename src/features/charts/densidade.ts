import type { GraphType } from '@/features/bud/bud.types';
import type {
  ChartLocalPeriod,
  ChartPoint,
  DashboardChart,
  SeriesChart,
} from '@/features/charts/charts.types';

/** Limites de legibilidade no canvas (lote 2 · #31). */
export const LINHA_MAX = 60;
export const BARRAS_MAX = 12;
export const DONUT_MAX = 6;

export type DensidadeReagrupamento = 'semana' | 'mes';

export type { ChartLocalPeriod };

export const CHART_LOCAL_PERIODS: ReadonlyArray<{ id: ChartLocalPeriod; label: string }> = [
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
  { id: '90d', label: '90d' },
  { id: 'tudo', label: 'Tudo' },
] as const;

export interface DensidadePonto {
  rotulo: string;
  valor: number;
  comparison?: number;
}

export interface DensidadeResult {
  pontos: DensidadePonto[];
  reagrupado_para: DensidadeReagrupamento | null;
  top_n?: number;
  /** Categorias fora do top N (barras) — abrem em “Ver todos”. */
  restantes?: DensidadePonto[];
  /** Quantidade de pontos (dias) antes do reagrupamento. */
  dias_origem?: number;
}

const LOCAL_PERIOD_DAYS: Record<Exclude<ChartLocalPeriod, 'tudo'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

export function filterByLocalPeriod(
  pontos: DensidadePonto[],
  periodo: ChartLocalPeriod,
): DensidadePonto[] {
  if (periodo === 'tudo') return pontos;
  const days = LOCAL_PERIOD_DAYS[periodo];
  if (pontos.length <= days) return pontos;
  return pontos.slice(-days);
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function bucketLabel(points: DensidadePonto[], index: number, size: number): string {
  const start = points[index * size];
  if (!start) return `S${index + 1}`;
  if (size >= 28) {
    return start.rotulo.slice(0, 7) || `M${index + 1}`;
  }
  return start.rotulo.length <= 8 ? start.rotulo : `S${index + 1}`;
}

function aggregateBuckets(
  pontos: DensidadePonto[],
  size: number,
  reagrupado_para: DensidadeReagrupamento,
): DensidadeResult {
  const buckets: DensidadePonto[] = [];
  for (let index = 0; index * size < pontos.length; index += 1) {
    const slice = pontos.slice(index * size, index * size + size);
    buckets.push({
      rotulo: bucketLabel(pontos, index, size),
      valor: average(slice.map((point) => point.valor)),
      comparison:
        slice.some((point) => point.comparison !== undefined)
          ? average(slice.map((point) => point.comparison ?? 0))
          : undefined,
    });
  }
  return {
    pontos: buckets,
    reagrupado_para,
    dias_origem: pontos.length,
  };
}

function densifySeries(pontos: DensidadePonto[]): DensidadeResult {
  if (pontos.length <= LINHA_MAX) {
    return { pontos, reagrupado_para: null };
  }

  const weekly = aggregateBuckets(pontos, 7, 'semana');
  if (weekly.pontos.length <= LINHA_MAX) return weekly;
  return aggregateBuckets(pontos, 30, 'mes');
}

function densifyBars(pontos: DensidadePonto[]): DensidadeResult {
  if (pontos.length <= BARRAS_MAX) {
    return { pontos, reagrupado_para: null };
  }

  const ranked = [...pontos].sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor));
  return {
    pontos: ranked.slice(0, BARRAS_MAX),
    restantes: ranked.slice(BARRAS_MAX),
    reagrupado_para: null,
    top_n: BARRAS_MAX,
    dias_origem: pontos.length,
  };
}

function densifyDonut(pontos: DensidadePonto[]): DensidadeResult {
  if (pontos.length <= DONUT_MAX) {
    return { pontos, reagrupado_para: null };
  }

  const ranked = [...pontos].sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor));
  const top = ranked.slice(0, DONUT_MAX - 1);
  const rest = ranked.slice(DONUT_MAX - 1);
  return {
    pontos: [
      ...top,
      {
        rotulo: 'Outros',
        valor: rest.reduce((sum, point) => sum + point.valor, 0),
      },
    ],
    reagrupado_para: null,
    top_n: DONUT_MAX,
    dias_origem: pontos.length,
  };
}

/**
 * Aplica a regra de densidade do app antes de desenhar.
 * Linha/área: até 60 pontos; acima disso dia → semana → mês.
 * Barras: até 12 categorias; o resto fica em `restantes` para “Ver todos”.
 * Donut: até 6 fatias (resto → "Outros").
 */
export function aplicarDensidade(
  tipo: GraphType | 'line' | 'bar' | 'area' | 'donut' | 'kpi',
  pontos: DensidadePonto[],
): DensidadeResult {
  if (tipo === 'kpi') return { pontos, reagrupado_para: null };

  if (tipo === 'linha' || tipo === 'area' || tipo === 'line') {
    return densifySeries(pontos);
  }
  if (tipo === 'barras' || tipo === 'bar') return densifyBars(pontos);
  if (tipo === 'donut') return densifyDonut(pontos);
  return { pontos, reagrupado_para: null };
}

export function densidadeNotice(result: DensidadeResult): string | undefined {
  if (!result.reagrupado_para || !result.dias_origem) return undefined;
  const unit = result.reagrupado_para === 'semana' ? 'semana' : 'mês';
  return `${result.dias_origem} dias · agrupado por ${unit} para caber`;
}

export function needsLocalPeriodSelector(
  tipo: GraphType | 'line' | 'bar' | 'area' | 'donut' | 'kpi',
  pontosCount: number,
): boolean {
  return tipo === 'linha' || tipo === 'area' || tipo === 'line'
    ? pontosCount > LINHA_MAX
    : false;
}

function isSeriesChart(chart: DashboardChart): chart is SeriesChart {
  return chart.kind === 'line' || chart.kind === 'bar' || chart.kind === 'area';
}

function toDensidadePontos(points: ChartPoint[]): DensidadePonto[] {
  return points.map((point) => ({
    rotulo: point.label,
    valor: point.value,
    comparison: point.comparison,
  }));
}

/** Aplica filtro local + densidade e anexa o aviso no rodapé do card. */
export function withChartDensity(
  chart: DashboardChart,
  periodoLocal: ChartLocalPeriod = chart.periodoLocal ?? 'tudo',
): DashboardChart {
  if (!isSeriesChart(chart)) return chart;

  const raw = chart.rawPoints ?? chart.points;
  const showLocalPeriod = needsLocalPeriodSelector(chart.kind, raw.length);
  const windowed = filterByLocalPeriod(toDensidadePontos(raw), periodoLocal);
  const density = aplicarDensidade(chart.kind, windowed);
  const notice = densidadeNotice(density);
  const toChartPoints = (items: DensidadePonto[]): ChartPoint[] =>
    items.map((point) => ({
      label: point.rotulo,
      value: point.valor,
      comparison: point.comparison,
    }));
  const points = toChartPoints(density.pontos);
  const overflowPoints =
    density.restantes && density.restantes.length > 0
      ? toChartPoints([...density.pontos, ...density.restantes])
      : undefined;

  return {
    ...chart,
    rawPoints: raw,
    points,
    overflowPoints,
    periodoLocal,
    showLocalPeriod,
    footerMeta: notice
      ? {
          ...chart.footerMeta,
          notices: [chart.footerMeta?.notices, notice].filter(Boolean).join(' · ') || notice,
        }
      : chart.footerMeta,
  };
}
