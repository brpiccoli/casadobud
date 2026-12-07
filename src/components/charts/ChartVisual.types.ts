import type { DonutChart, SeriesChart } from '@/features/charts/charts.types';

import type { CategoryTickInterval } from './ChartAxes.types';

export interface ChartVisualProps {
  chart: SeriesChart | DonutChart;
  showAxis?: boolean;
  /** Número no centro do donut. Miniaturas (modal de modelos) ficam só com o anel. */
  showCenter?: boolean;
  /** Intervalo dos ticks do eixo X; se omitido, deriva da quantidade de pontos. */
  tickInterval?: CategoryTickInterval;
}

export interface HighlightDotProps {
  cx?: number;
  cy?: number;
  index?: number;
  highlightIndex?: number;
}
