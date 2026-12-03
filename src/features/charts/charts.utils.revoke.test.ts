import { describe, expect, it } from 'vitest';

import { applyVinculoRevogadoEffects, countAthletesInGroups } from './charts.utils';
import type { DashboardChart } from './charts.types';

const baseChart = {
  id: 'engajamento',
  presetId: 'engajamento_clube',
  kind: 'engagement' as const,
  origin: 'padrao' as const,
  title: 'Engajamento',
  footer: '',
  layout: { x: 0, y: 0, w: 4, h: 2 },
  checkinPct: 72,
  checkinCaption: 'check-in',
  checkinTrend: 'up' as const,
  pesquisaPct: 64,
  pesquisaCaption: 'pesquisa',
  sparkline: [1, 2, 3],
  sparklineCaption: '7d',
};

describe('applyVinculoRevogadoEffects', () => {
  it('adiciona aviso quando alguém saiu e bloqueia agregado com k < 5', () => {
    const [chart] = applyVinculoRevogadoEffects([baseChart as DashboardChart], {
      departedCount: 1,
      activeCount: 4,
    });

    expect(chart?.footerMeta?.notices).toContain('1 pessoa saiu do grupo');
    expect(chart?.status).toBe('K_ANONIMATO');
    expect(chart?.footerMeta?.n).toBe(4);
  });

  it('conta o recorte filtrado por categoria, não o elenco inteiro', () => {
    const athletes = [
      { categoria: 'Sub-17' },
      { categoria: 'Sub-17' },
      { categoria: 'Sub-17' },
      { categoria: 'Sub-17' },
      { categoria: 'Sub-20' },
    ];
    expect(countAthletesInGroups(athletes, [])).toBe(5);
    expect(countAthletesInGroups(athletes, ['Sub-17'])).toBe(4);
  });

  it('não bloqueia fila de alertas', () => {
    const fila = {
      id: 'fila',
      presetId: 'fila_alertas',
      kind: 'alert_queue' as const,
      origin: 'padrao' as const,
      title: 'Fila',
      footer: '',
      layout: { x: 0, y: 0, w: 5, h: 2 },
      items: [],
    };

    const [chart] = applyVinculoRevogadoEffects([fila as DashboardChart], {
      departedCount: 2,
      activeCount: 3,
    });

    expect(chart?.status).toBeUndefined();
    expect(chart?.footerMeta?.notices).toBeUndefined();
  });
});
