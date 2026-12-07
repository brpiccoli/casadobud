import { CHART_COLORS } from '@/features/charts/charts.constants';

import { AXIS_LABEL_STYLE } from './ChartAxes.styles';
import type { CategoryTickInterval } from './ChartAxes.types';

export const AXIS_TICK = {
  fill: CHART_COLORS.axis,
  fontSize: 12,
} as const;

/** Largura aproximada de um rótulo "08/12" no eixo X. */
export const CATEGORY_TICK_LABEL_WIDTH_PX = 40;
/** Fallback quando o plot ainda não mediu a largura. */
export const CATEGORY_TICK_FALLBACK_WIDTH_PX = 420;

/**
 * Calcula o `interval` do XAxis para evitar rótulos sobrepostos.
 * `0` = todos; `n` = mostra 1 a cada n+1; `preserveStartEnd` em plot muito estreito.
 */
export function resolveCategoryTickInterval(
  pointCount: number,
  plotWidthPx?: number | null,
): CategoryTickInterval {
  if (pointCount <= 1) return 0;

  const width =
    plotWidthPx && plotWidthPx > 0 ? plotWidthPx : CATEGORY_TICK_FALLBACK_WIDTH_PX;

  if (width < CATEGORY_TICK_LABEL_WIDTH_PX * 3) {
    return 'preserveStartEnd';
  }

  const maxLabels = Math.max(2, Math.floor(width / CATEGORY_TICK_LABEL_WIDTH_PX));
  if (pointCount <= maxLabels) return 0;
  return Math.ceil(pointCount / maxLabels) - 1;
}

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
