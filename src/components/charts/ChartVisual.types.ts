import type { DonutChart, SeriesChart } from '@/features/charts/charts.types';

export interface ChartVisualProps {
  chart: SeriesChart | DonutChart;
  showAxis?: boolean;
  /** Número no centro do donut. Miniaturas (modal de modelos) ficam só com o anel. */
  showCenter?: boolean;
  /** Intervalo dos ticks do eixo X quando o card está estreito (#34). */
  tickInterval?: number | 'preserveStartEnd';
}

export interface HighlightDotProps {
  cx?: number;
  cy?: number;
  index?: number;
  highlightIndex?: number;
}
