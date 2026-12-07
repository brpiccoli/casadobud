/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import {
  CATEGORY_TICK_FALLBACK_WIDTH_PX,
  CATEGORY_TICK_LABEL_WIDTH_PX,
  resolveCategoryTickInterval,
} from './ChartAxes.utils';

describe('resolveCategoryTickInterval', () => {
  it('mostra todos os rótulos quando cabem na largura', () => {
    expect(resolveCategoryTickInterval(7, 420)).toBe(0);
  });

  it('pula rótulos em série de 30 dias para evitar sobreposição', () => {
    const interval = resolveCategoryTickInterval(30, 420);
    expect(interval).toBeGreaterThan(0);
    expect(typeof interval).toBe('number');
    const maxLabels = Math.floor(420 / CATEGORY_TICK_LABEL_WIDTH_PX);
    const shown = Math.ceil(30 / ((interval as number) + 1));
    expect(shown).toBeLessThanOrEqual(maxLabels + 1);
  });

  it('usa preserveStartEnd em plot muito estreito', () => {
    expect(resolveCategoryTickInterval(30, 80)).toBe('preserveStartEnd');
  });

  it('usa largura fallback quando o plot ainda não mediu', () => {
    const withFallback = resolveCategoryTickInterval(30);
    const explicit = resolveCategoryTickInterval(30, CATEGORY_TICK_FALLBACK_WIDTH_PX);
    expect(withFallback).toBe(explicit);
  });
});
