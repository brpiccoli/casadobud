import { DEFAULT_CHART_LAYOUTS } from './charts.constants';
import {
  applyLayoutChange,
  clampLayout,
  expandLayout,
  findPlacement,
  layoutsOverlap,
  shrinkLayout,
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

  it('expande e compacta respeitando o tamanho mínimo do tipo', () => {
    const compact = DEFAULT_CHART_LAYOUTS.semaforo_bemestar;
    const expanded = expandLayout(compact, 'semaforo');
    expect(expanded.w).toBeGreaterThan(compact.w);
    expect(shrinkLayout(expanded, 'semaforo')).toEqual({
      ...compact,
      ...DEFAULT_CHART_LAYOUTS.semaforo_bemestar,
      w: 5,
      h: 2,
      x: compact.x,
      y: compact.y,
    });
  });
});
