import { beforeEach, describe, expect, it } from 'vitest';

import { fetchAthleteClinical, resetAthletesStore } from '@/features/athletes/athletes.service';
import { clearIngestLog, getIngestLog } from '@/features/integration';

import { HOOPER_MODELO_ID, LEMBRETE_PADRAO } from './checkins.constants';
import {
  fetchCheckinChartSources,
  fetchCheckinModelos,
  fetchCheckinRoster,
  fetchCheckinSerie,
  listAthleteCheckins,
  PrescribeCheckinValidationError,
  prescribeCheckin,
  recordCheckinResposta,
} from './checkins.service';
import type { PrescribeCheckinInput } from './checkins.types';

const NOW = new Date(2026, 11, 3, 12, 0);
const DAY_MS = 24 * 60 * 60 * 1000;

function input(overrides: Partial<PrescribeCheckinInput> = {}): PrescribeCheckinInput {
  return {
    modeloId: HOOPER_MODELO_ID,
    novoModelo: null,
    alvo: { tipo: 'atletas', ids: ['atl-s17-04'] },
    inicio: new Date(2026, 11, 3, 9, 0).toISOString(),
    cadencia: '3x_semana',
    duracaoSemanas: 4,
    contexto: 'pos_lesao',
    contextoOutro: '',
    lembrete: LEMBRETE_PADRAO,
    ...overrides,
  };
}

describe('checkins.service', () => {
  beforeEach(() => {
    resetAthletesStore();
    clearIngestLog();
  });

  it('3× por semana por 4 semanas cria uma linha por atleta com dias {1,3,5} e fim = início + 28 dias', async () => {
    const result = await prescribeCheckin(
      input({ alvo: { tipo: 'categoria', categoria: 'Sub-17' } }),
      NOW,
    );
    expect(result.prescricoes).toHaveLength(12);
    expect(new Set(result.prescricoes.map((item) => item.loteId)).size).toBe(1);
    const first = result.prescricoes[0];
    expect(first?.diasSemana).toEqual([1, 3, 5]);
    expect(new Date(first?.fim ?? '').getTime() - new Date(first?.inicio ?? '').getTime()).toBe(
      28 * DAY_MS,
    );
    expect(first?.lembrete).toEqual(LEMBRETE_PADRAO);
  });

  it('o lembrete e o modelo seguem no pedido para o app', async () => {
    await prescribeCheckin(input(), NOW);
    const [envelope] = getIngestLog();
    expect(envelope?.eventType).toBe('checkin.prescrito');
    const payload = envelope?.payload as {
      modelo: { id: string | null };
      prescricoes: Array<{ lembrete: unknown }>;
    };
    expect(payload.modelo.id).toBeNull();
    expect(payload.prescricoes[0]?.lembrete).toEqual(LEMBRETE_PADRAO);
  });

  it('check-in rápido com 3 itens cria checkin_modelo e prescrição com modelo_id', async () => {
    const result = await prescribeCheckin(
      input({
        novoModelo: {
          nome: 'Pós-lesão · joelho',
          itens: ['Dor no joelho hoje', '', 'Sono', 'Humor'],
        },
      }),
      NOW,
    );
    expect(result.modelo.tipo).toBe('personalizado');
    expect(result.modelo.itens.map((item) => item.label)).toEqual([
      'Dor no joelho hoje',
      'Sono',
      'Humor',
    ]);
    expect(result.prescricoes[0]?.modeloId).toBe(result.modelo.id);
    const modelos = await fetchCheckinModelos();
    expect(modelos.map((modelo) => modelo.id)).toContain(result.modelo.id);
  });

  it('nada é gravado quando a prescrição é inválida', async () => {
    await expect(
      prescribeCheckin(input({ alvo: { tipo: 'atletas', ids: [] } }), NOW),
    ).rejects.toBeInstanceOf(PrescribeCheckinValidationError);
    expect(getIngestLog()).toHaveLength(0);
    expect(listAthleteCheckins('atl-s17-04')).toHaveLength(0);
  });

  it('nova prescrição substitui a anterior e avisa quem já tinha check-in ativo', async () => {
    await prescribeCheckin(input({ alvo: { tipo: 'atletas', ids: ['atl-s17-04'] } }), NOW);
    const second = await prescribeCheckin(
      input({ alvo: { tipo: 'atletas', ids: ['atl-s17-04', 'atl-s17-06'] } }),
      NOW,
    );
    expect(second.substituidos).toEqual(['atl-s17-04']);
    const ativas = listAthleteCheckins('atl-s17-04').filter(
      (item) => item.prescricao.estado === 'ativa',
    );
    expect(ativas).toHaveLength(1);
    const roster = await fetchCheckinRoster();
    expect(roster.find((item) => item.id === 'atl-s17-06')?.prescricaoAtiva).toBe(true);
  });

  it('a Visão do atleta mostra a prescrição ativa e o check-in rápido como série', async () => {
    const before = await fetchAthleteClinical('atl-s17-06');
    expect(before?.prescricao).toBeNull();

    await prescribeCheckin(
      input({
        alvo: { tipo: 'atletas', ids: ['atl-s17-06'] },
        cadencia: 'diario',
        novoModelo: { nome: 'Viagem', itens: ['Sono', 'Energia', 'Humor'] },
      }),
      NOW,
    );
    const after = await fetchAthleteClinical('atl-s17-06');
    expect(after?.prescricao).toMatchObject({ cadencia: 'diário', adesaoPct: 0 });
    expect(after?.checkins[0]).toMatchObject({ nome: 'Viagem', status: 'ativo', respondidos: 0 });
    expect(after?.checkins[0]?.itens).toHaveLength(3);
  });

  it('toda resposta vira fonte de gráfico; modelo próprio só tem média bruta', async () => {
    const { prescricoes, modelo } = await prescribeCheckin(
      input({
        novoModelo: { nome: 'Pós-lesão', itens: ['Dor', 'Sono', 'Humor'] },
        cadencia: 'diario',
      }),
      NOW,
    );
    const prescricao = prescricoes[0];
    const [dor, sono] = modelo.itens;
    expect(prescricao && dor && sono).toBeTruthy();
    if (!prescricao || !dor || !sono) return;

    ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'].forEach(
      (data, index) => {
        recordCheckinResposta({
          prescricaoId: prescricao.id,
          data,
          valores: { [dor.id]: 3 + (index % 3), [sono.id]: 5, 'item-3': 9 },
        });
      },
    );

    const sources = await fetchCheckinChartSources();
    const source = sources.find((item) => item.modeloId === modelo.id);
    expect(source).toMatchObject({ nome: 'Pós-lesão', temZAzul: false, respostas: 10 });
    expect(sources.find((item) => item.modeloId === HOOPER_MODELO_ID)?.temZAzul).toBe(true);

    const item = await fetchCheckinSerie({
      modeloId: modelo.id,
      medida: dor.id,
      participanteIds: ['atl-s17-04'],
    });
    expect(item.temZAzul).toBe(false);
    expect(item.pontos.map((point) => point.valor)).toEqual([3, 4, 5, 3, 4]);

    const composto = await fetchCheckinSerie({
      modeloId: modelo.id,
      medida: 'composto',
      participanteIds: ['atl-s17-04'],
    });
    expect(composto.pontos).toHaveLength(5);
    expect(composto.pontos[0]?.valor).toBe(4);

    const snapshot = await fetchAthleteClinical('atl-s17-04');
    expect(snapshot?.checkins[0]).toMatchObject({ respondidos: 5, nome: 'Pós-lesão' });
  });
});
