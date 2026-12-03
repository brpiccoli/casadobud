import { beforeEach, describe, expect, it } from 'vitest';

import { resetAthletesStore } from '@/features/athletes/athletes.service';
import type { GraphCheckinSource } from '@/features/bud/bud.types';

import {
  CHECKIN_COMPOSITE_ID,
  defaultCheckinSource,
  fetchCheckinGraphSeries,
  resolveCheckinSource,
} from './checkins.graph';
import {
  fetchCheckinChartSources,
  fetchCheckinRoster,
  resetCheckinsStore,
} from './checkins.service';

async function sourceFor(overrides: Partial<GraphCheckinSource> = {}) {
  const [sources, roster] = await Promise.all([fetchCheckinChartSources(), fetchCheckinRoster()]);
  const modelo = sources.find((item) => item.tipo === 'padrao') ?? sources[0];
  const athlete = roster.find((item) => item.checkinsCount > 0) ?? roster[0];
  return {
    modelo,
    athlete,
    source: {
      ...defaultCheckinSource(modelo, { tipo: 'atletas', ids: [athlete.id] }),
      ...overrides,
    },
  };
}

describe('checkins.graph', () => {
  beforeEach(() => {
    resetAthletesStore();
    resetCheckinsStore();
  });

  it('preenche os nomes do check-in e das pessoas para título e eixos', async () => {
    const { modelo, athlete, source } = await sourceFor();

    const resolved = await resolveCheckinSource(source);

    expect(resolved.modeloNome).toBe(modelo.nome);
    expect(resolved.medidaRotulo).toBe('Composto');
    expect(resolved.alvoRotulo).toBe(athlete.nomeCurto);
  });

  it('devolve uma série com o nome de quem foi escolhido', async () => {
    const { source } = await sourceFor();
    const resolved = await resolveCheckinSource(source);

    const [serie] = await fetchCheckinGraphSeries(resolved);

    expect(serie.rotulo).toBe(resolved.alvoRotulo);
    expect(serie.resumo.valor).toBe(serie.pontos.at(-1)?.valor ?? 0);
  });

  it('a janela de 7 dias recorta a série', async () => {
    const { source } = await sourceFor({ medida: CHECKIN_COMPOSITE_ID });
    const resolved = await resolveCheckinSource(source);

    const [full] = await fetchCheckinGraphSeries({ ...resolved, janela: 'prescricao' });
    const [week] = await fetchCheckinGraphSeries({ ...resolved, janela: 7 });

    expect(week.pontos.length).toBeLessThanOrEqual(7);
    expect(week.pontos.length).toBeLessThanOrEqual(full.pontos.length);
  });

  it('escolher uma categoria junta todo o grupo', async () => {
    const { modelo } = await sourceFor();
    const source = defaultCheckinSource(modelo, { tipo: 'categoria', categoria: 'Sub-17' });

    const resolved = await resolveCheckinSource(source);

    expect(resolved.alvoRotulo).toBe('Elenco Sub-17');
  });
});
