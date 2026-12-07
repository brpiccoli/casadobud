import { DEFAULT_CHART_LAYOUTS } from './charts.constants';
import {
  applyLayoutChange,
  clampLayout,
  findPlacement,
  isAtMinSize,
  layoutsOverlap,
} from './charts.layout';
import { buildDashboardChartsMock } from './charts.mocks';

describe('charts.layout', () => {
  it('impede o card de sair da grade de 12 colunas', () => {
    expect(clampLayout({ x: 10, y: -2, w: 8, h: 8 }, 'bar')).toEqual({
      x: 4,
      y: 0,
      w: 8,
      h: 8,
    });
  });

  it('encontra o primeiro espaço livre sem sobrepor os cards do dashboard', () => {
    const occupied = buildDashboardChartsMock().map((chart) => chart.layout);
    expect(findPlacement(occupied, { w: 3, h: 2 })).toEqual(
      DEFAULT_CHART_LAYOUTS.novo_grafico_slot,
    );
  });

  it('empura o card sobreposto para baixo ao mover', () => {
    const charts = buildDashboardChartsMock();
    const next = applyLayoutChange(charts, 'semaforo_bemestar', {
      x: 0,
      y: 0,
      w: 5,
      h: 2,
    });
    const moved = next.find((chart) => chart.id === 'semaforo_bemestar');
    const fila = next.find((chart) => chart.id === 'fila_alertas');

    expect(moved?.layout).toEqual({ x: 0, y: 0, w: 5, h: 2 });
    expect(fila?.layout.y).toBeGreaterThanOrEqual(2);
    expect(layoutsOverlap(moved!.layout, fila!.layout)).toBe(false);
  });

  it('aplica o mínimo por tipo ao redimensionar (linha/barras 4×3, donut 3×3, KPI 2×2)', () => {
    expect(clampLayout({ x: 0, y: 0, w: 1, h: 1 }, 'bar')).toEqual({ x: 0, y: 0, w: 4, h: 3 });
    expect(clampLayout({ x: 0, y: 0, w: 1, h: 1 }, 'donut')).toEqual({ x: 0, y: 0, w: 3, h: 3 });
    expect(clampLayout({ x: 0, y: 0, w: 1, h: 1 }, 'kpi')).toEqual({ x: 0, y: 0, w: 2, h: 2 });
    expect(clampLayout({ x: 0, y: 0, w: 20, h: 20 }, 'line')).toEqual({
      x: 0,
      y: 0,
      w: 12,
      h: 8,
    });
  });

  it('marca o layout no mínimo do tipo', () => {
    expect(isAtMinSize({ x: 0, y: 0, w: 4, h: 3 }, 'line')).toBe(true);
    expect(isAtMinSize({ x: 0, y: 0, w: 8, h: 3 }, 'line')).toBe(true);
    expect(isAtMinSize({ x: 0, y: 0, w: 8, h: 4 }, 'line')).toBe(false);
  });
});
