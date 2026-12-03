import { CHART_COLORS } from '@/features/charts/charts.constants';

import { AXIS_LABEL_STYLE } from './ChartAxes.styles';

export const AXIS_TICK = {
  fill: CHART_COLORS.axis,
  fontSize: 12,
} as const;

export function bottomAxisLabel(label?: string) {
  if (!label) return undefined;
  return { value: label, position: 'insideBottom', offset: 0, style: AXIS_LABEL_STYLE } as const;
}

export function leftAxisLabel(label?: string) {
  if (!label) return undefined;
  return {
    value: label,
    angle: -90,
    position: 'insideLeft',
    offset: 4,
    style: { ...AXIS_LABEL_STYLE, textAnchor: 'middle' },
  } as const;
}
