import type { SeriesChart } from '@/features/charts/charts.types';

export interface ColorSwatch {
  label: string;
  cssVar: `--${string}`;
  className: string;
}

export interface TypeSample {
  token: string;
  className: string;
  sample: string;
}

export type AxisSampleKind = 'linha' | 'barras' | 'barrasH' | 'pareadas' | 'area';

export interface AxisSample {
  id: string;
  kind: AxisSampleKind;
  title: string;
  chart: SeriesChart;
}

export interface AxisSampleWidth {
  id: string;
  label: string;
  className: string;
}
