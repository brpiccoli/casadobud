import type { SeriesChart } from '@/features/charts/charts.types';

import {
  BARRAS_MAX,
  DONUT_MAX,
  LINHA_MAX,
  aplicarDensidade,
  densidadeNotice,
  filterByLocalPeriod,
  needsLocalPeriodSelector,
  withChartDensity,
} from './densidade';

function points(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    rotulo: `d${index + 1}`,
    valor: index + 1,
  }));
}

describe('densidade', () => {
  it('linha com até 60 pontos não reagrupa', () => {
    const result = aplicarDensidade('linha', points(LINHA_MAX));
    expect(result.pontos).toHaveLength(LINHA_MAX);
    expect(result.reagrupado_para).toBeNull();
  });

  it('96 dias viram ~14 pontos semanais', () => {
    const result = aplicarDensidade('linha', points(96));
    expect(result.reagrupado_para).toBe('semana');
    expect(result.pontos).toHaveLength(14);
    expect(densidadeNotice(result)).toBe('96 dias · agrupado por semana para caber');
  });

  it('filtro local 30d volta para pontos diários sem reagrupar', () => {
    const all = points(96);
    const window = filterByLocalPeriod(all, '30d');
    const result = aplicarDensidade('linha', window);
    expect(window).toHaveLength(30);
    expect(result.reagrupado_para).toBeNull();
    expect(result.pontos).toHaveLength(30);
  });

  it('barras acima do limite ficam com top N e o resto em restantes', () => {
    const result = aplicarDensidade('barras', points(20));
    expect(result.pontos).toHaveLength(BARRAS_MAX);
    expect(result.restantes).toHaveLength(20 - BARRAS_MAX);
    expect(result.top_n).toBe(BARRAS_MAX);
    expect(result.pontos.some((point) => point.rotulo === 'Outros')).toBe(false);
  });

  it('donut acima do limite cola o resto em Outros', () => {
    const result = aplicarDensidade('donut', points(10));
    expect(result.pontos).toHaveLength(DONUT_MAX);
    expect(result.pontos.at(-1)?.rotulo).toBe('Outros');
  });

  it('seletor local só aparece quando a série cheia passa do limite de linha', () => {
    expect(needsLocalPeriodSelector('linha', 96)).toBe(true);
    expect(needsLocalPeriodSelector('linha', 40)).toBe(false);
    expect(needsLocalPeriodSelector('barras', 96)).toBe(false);
  });

  it('withChartDensity reagrupa linha e guarda rawPoints para o dashboard', () => {
    const chart: SeriesChart = {
      id: 'c1',
      kind: 'line',
      origin: 'custom',
      title: 'Sono',
      footer: '',
      layout: { x: 0, y: 0, w: 2, h: 2 },
      points: points(96).map((point) => ({ label: point.rotulo, value: point.valor })),
    };
    const densified = withChartDensity(chart, 'tudo');
    expect(densified.kind).toBe('line');
    if (densified.kind !== 'line') return;
    expect(densified.points).toHaveLength(14);
    expect(densified.rawPoints).toHaveLength(96);
    expect(densified.showLocalPeriod).toBe(true);
    expect(densified.footerMeta?.notices).toContain('agrupado por semana');
  });

  it('withChartDensity em barras expõe overflowPoints para Ver todos', () => {
    const chart: SeriesChart = {
      id: 'c2',
      kind: 'bar',
      origin: 'custom',
      title: 'Barras',
      footer: '',
      layout: { x: 0, y: 0, w: 2, h: 2 },
      points: points(20).map((point) => ({ label: point.rotulo, value: point.valor })),
    };
    const densified = withChartDensity(chart);
    expect(densified.kind).toBe('bar');
    if (densified.kind !== 'bar') return;
    expect(densified.points).toHaveLength(BARRAS_MAX);
    expect(densified.overflowPoints).toHaveLength(20);
  });
});
