import { buildDashboardChartsMock, buildDefaultDashboard } from './charts.mocks';
import {
  acceptsGroupFilter,
  applyGroupsToCharts,
  applyPeriodToChart,
  applyPeriodToCharts,
  categoryFilterLabel,
  duplicateChart,
  insertAfter,
  insertChart,
  removeChart,
  renameChart,
  restoreChart,
  setChartDensePeriod,
} from './charts.utils';

describe('charts.utils', () => {
  const charts = buildDashboardChartsMock();

  it('duplica como gráfico personalizado logo após o original, sem sobrepor o layout', () => {
    const copy = duplicateChart(charts[0], 'copy-id');
    const next = insertAfter(charts, charts[0].id, copy);

    expect(next[1]).toMatchObject({ id: 'copy-id', origin: 'custom' });
    expect(next[1].title).toBe(`${charts[0].title} (cópia)`);
    expect(next).toHaveLength(charts.length + 1);
    expect(next[1].layout).not.toEqual(charts[0].layout);
  });

  it('remove e restaura na mesma posição (desfazer)', () => {
    const target = charts[3];
    const { charts: withoutTarget, removed, index } = removeChart(charts, target.id);

    expect(withoutTarget).toHaveLength(charts.length - 1);
    expect(removed).toBe(target);

    const restored = restoreChart(withoutTarget, target, index);
    expect(restored.map((chart) => chart.id)).toEqual(charts.map((chart) => chart.id));
  });

  it('desfazer exclusão restaura a série canônica, não a visão do período', () => {
    const target = charts[0];
    const scaled = applyPeriodToChart(target, 'last7Days');
    const { charts: withoutTarget, removed, index } = removeChart(charts, scaled.id);

    expect(removed).toEqual(target);
    expect(removed).not.toEqual(scaled);

    const restored = restoreChart(withoutTarget, removed!, index);
    expect(restored[0]).toEqual(target);
  });

  it('não duplica ao restaurar um gráfico que já está no dashboard', () => {
    expect(restoreChart(charts, charts[0], 2)).toBe(charts);
  });

  it('renomeia o título e ignora vazio', () => {
    expect(renameChart(charts, charts[0].id, '  Ritmo do time  ')[0].title).toBe('Ritmo do time');
    expect(renameChart(charts, charts[0].id, '   ')).toBe(charts);
  });

  it('reconsulta o card ao trocar o período sem perder identidade', () => {
    const source = charts[0];
    const scaled = applyPeriodToChart(source, 'last7Days');
    expect(scaled.id).toBe(source.id);
    if (source.kind !== 'line' || scaled.kind !== 'line')
      throw new Error('esperado gráfico de linha');
    expect(scaled.points).toHaveLength(7);
    expect(scaled.points[0].value).not.toBe(source.points[0].value);
  });

  it('coloca um gráfico novo no primeiro espaço livre', () => {
    const incoming = duplicateChart(charts[3], 'new-id');
    const next = insertChart(charts, incoming);
    expect(next[0].id).toBe('new-id');
    expect(next[0].layout.y).toBeGreaterThanOrEqual(4);
  });

  describe('filtro por categoria', () => {
    it('sem categorias escolhidas devolve os cards como estão', () => {
      expect(applyGroupsToCharts(charts, [])).toEqual(charts);
    });

    it('marca o escopo dos cards compatíveis e mostra "todos" nos que não aceitam o filtro', () => {
      const withUso = [
        ...buildDefaultDashboard({ trilha: 'instituicao', papel: 'gestao' }),
        ...charts,
      ];
      const filtered = applyGroupsToCharts(withUso, ['Sub-17', 'Sub-20']);

      const usoBud = filtered.find((chart) => chart.presetId === 'uso_bud');
      const fila = filtered.find((chart) => chart.presetId === 'fila_alertas');

      expect(acceptsGroupFilter(usoBud!)).toBe(false);
      expect(usoBud?.groupScope).toBe('todos');
      expect(fila?.groupScope).toBe('Sub-17, Sub-20');
    });

    it('reconsulta a série dos cards compatíveis com a mesma seleção sempre igual', () => {
      const line = buildDefaultDashboard({ trilha: 'instituicao', papel: 'psicologo' }).find(
        (chart) => chart.kind === 'line',
      )!;
      const [first] = applyGroupsToCharts([line], ['Sub-17']);
      const [again] = applyGroupsToCharts([line], ['Sub-17']);

      expect(first).toEqual(again);
      expect(first.groupScope).toBe('Sub-17');
    });

    it('resume a seleção no chip', () => {
      expect(categoryFilterLabel([])).toBe('Todas');
      expect(categoryFilterLabel(['Sub-17'])).toBe('Sub-17');
      expect(categoryFilterLabel(['Sub-17', 'Sub-20'])).toBe('2 categorias');
    });
  });

  describe('período denso do card reagrupado', () => {
    const seriesCharts = buildDefaultDashboard({ trilha: 'clube', papel: 'gestao' });

    it('grava a escolha no card e deixa de seguir o período global', () => {
      const bar = seriesCharts.find((chart) => chart.kind === 'bar')!;
      const next = setChartDensePeriod([bar], bar.id, '90d');
      expect(next[0]).toMatchObject({
        densePeriod: '90d',
        usaPeriodoGlobal: false,
        agrupamentoHint: 'agrupado por semana',
      });
    });

    it('reconsulta o card pelo período denso sem afetar os demais', () => {
      const source = seriesCharts.find((chart) => chart.kind === 'bar')!;
      const otherSource = seriesCharts.find((chart) => chart.kind === 'area')!;
      const withDense = setChartDensePeriod([source, otherSource], source.id, '7d');
      const viewed = applyPeriodToCharts(withDense, 'last90Days');
      const dense = viewed.find((chart) => chart.id === source.id)!;
      const other = viewed.find((chart) => chart.id === otherSource.id)!;

      expect(dense).toEqual(applyPeriodToChart(withDense[0], 'last7Days'));
      expect(other).toEqual(applyPeriodToChart(otherSource, 'last90Days'));
    });
  });
});
