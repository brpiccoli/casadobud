import { beforeEach, describe, expect, it } from 'vitest';

import { fetchAthleteClinical, registerIntervention, resetAthletesStore } from './athletes.service';

describe('athletes.service', () => {
  beforeEach(() => resetAthletesStore());

  it('carrega o snapshot do Clube Demo com blocos clínicos preenchidos', async () => {
    const snapshot = await fetchAthleteClinical('atl-s17-03');
    expect(snapshot?.linhaTempo.length).toBeGreaterThan(0);
    expect(snapshot?.radar).toHaveLength(7);
    expect(snapshot?.baseline.ready).toBe(true);
    expect(snapshot?.intervencoes.length).toBeGreaterThan(0);
  });

  it('com 6 check-ins não há linha de base', async () => {
    const snapshot = await fetchAthleteClinical('atl-s17-09');
    expect(snapshot?.baseline).toMatchObject({ ready: false, checkinsCount: 6 });
  });

  it('registra intervenção sem alerta aberto e ela aparece primeiro', async () => {
    const before = await fetchAthleteClinical('atl-s17-04');
    await registerIntervention({
      participanteId: 'atl-s17-04',
      tipo: 'telefone',
      quando: new Date().toISOString(),
      nota: ' conversa rápida ',
      desfecho: 'sem_risco_atual',
      fecharAlertaId: null,
      passo3: null,
    });
    const after = await fetchAthleteClinical('atl-s17-04');
    expect(before?.alertasAbertos).toHaveLength(0);
    expect(after?.intervencoes[0]).toMatchObject({ tipo: 'telefone', nota: 'conversa rápida' });
  });

  it('fechar o alerta encerra o alerta aberto do atleta', async () => {
    const before = await fetchAthleteClinical('atl-s17-01');
    const alertaId = before?.alertasAbertos[0]?.id ?? null;
    expect(alertaId).not.toBeNull();

    await registerIntervention({
      participanteId: 'atl-s17-01',
      tipo: 'presencial',
      quando: new Date().toISOString(),
      nota: '',
      desfecho: 'seguro_com_plano',
      fecharAlertaId: alertaId,
      passo3: null,
    });

    const after = await fetchAthleteClinical('atl-s17-01');
    expect(after?.alertasAbertos).toHaveLength(0);
    expect(after?.intervencoes[0]?.alertaFechado?.id).toBe(alertaId);
  });

  it('a nota nunca é lida pelo chat, pelo modelo nem pelas integrações', () => {
    const sources = import.meta.glob<string>(
      ['../bud/*.ts', '../chat/*.ts', '../voice/*.ts', '../integration/*.ts', '!../**/*.test.ts'],
      { query: '?raw', import: 'default', eager: true },
    );
    const offenders = Object.entries(sources)
      .filter(([, source]) => /features\/athletes|\.\.\/athletes/.test(source))
      .map(([file]) => file);
    expect(Object.keys(sources).length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });
});
