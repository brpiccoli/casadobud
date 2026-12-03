import type { ReactNode } from 'react';

import type { AxisSample, ColorSwatch } from '@/features/foundations/foundations.types';

export interface FoundationsPanelProps {
  title: string;
  children: ReactNode;
  wide?: boolean;
}

export interface SwatchProps {
  swatch: ColorSwatch;
}

export interface AxisSampleChartProps {
  sample: AxisSample;
}
