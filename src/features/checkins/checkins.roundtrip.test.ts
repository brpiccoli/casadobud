import { beforeEach, describe, expect, it } from 'vitest';

import { fetchAlertasAbertos } from '@/features/alerts/alerts.service';
import { fetchAthleteClinical, resetAthletesStore } from '@/features/athletes/athletes.service';
import { clearIngestLog, getIngestLog } from '@/features/integration';
import type { CheckinRespostaContract } from '@/features/integration';

import { HOOPER_MODELO, HOOPER_MODELO_ID, LEMBRETE_PADRAO } from './checkins.constants';
import {
  CheckinResponderError,
  fetchCheckinChartSources,
  fetchCheckinSerie,
  listAthleteCheckins,
  listPedidosPendentes,
  prescribeCheckin,
  respondCheckin,
} from './checkins.service';
import type { CheckinRespostaItemInput, PrescribeCheckinInput } from './checkins.types';
import { addDaysToKey, rawAverageByItem } from './checkins.utils';

/**
 * Simulador do lado casadobud do fluxo 2 + 3:
 * prescrever → fila de saída → app_pedidos_pendentes → app_checkin_responder → ingest → z / azul / séries.
 * O app (Companion) não participa: aqui ele é só quem chama as duas funções.
 */

const PRESCRICAO_DIA = new Date(2026, 11, 3, 9, 0);
const START_KEY = '2026-12-03';
const ATLETA = 'atl-s17-04';

function input(overrides: Partial<PrescribeCheckinInput> = {}): PrescribeCheckinInput {
  return {
    modeloId: HOOPER_MODELO_ID,
    novoModelo: null,
    alvo: { tipo: 'atletas', ids: [ATLETA] },
    inicio: PRESCRICAO_DIA.toISOString(),
    cadencia: 'diario',
    duracaoSemanas: 4,
    contexto: 'pos_lesao',
    contextoOutro: '',
    lembrete: LEMBRETE_PADRAO,
    ...overrides,
  };
}

/** Distribui um composto (5 a 35) pelos 5 itens do Hooper. */
function hooperItems(composto: number): CheckinRespostaItemInput[] {
  const base = Math.floor(composto / 5);
  const extra = composto - base * 5;
  return HOOPER_MODELO.itens.map((item, index) => ({
    itemId: item.id,
    valor: base + (index < extra ? 1 : 0),
  }));
}

function dayAt(offset: number): string {
  return addDaysToKey(START_KEY, offset);
}

function endOfDay(dateKey: string): Date {
  const [year = 0, month = 1, day = 1] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 21, 0);
}

describe('check-in prescrito · ida e volta (simulador casadobud)', () => {
  beforeEach(() => {
    resetAthletesStore();
    clearIngestLog();
  });

  it('a prescrição vai na fila de saída com modelo e lembrete, e só aparece nos dias da cadência', async () => {
    const { prescricoes } = await prescribeCheckin(
      input({ cadencia: '3x_semana' }),
      PRESCRICAO_DIA,
    );
    const envelope = getIngestLog().find((item) => item.eventType === 'checkin.prescrito');
    const payload = envelope?.payload as {
      modelo: { id: string | null; tipo: string; itens: Array<{ rotulo: string; escala: number }> };
      prescricoes: Array<{ id: string; modeloId: string | null; lembrete: unknown }>;
    };
    expect(payload.modelo.id).toBeNull();
    expect(payload.modelo.tipo).toBe('padrao');
    expect(payload.modelo.itens).toHaveLength(5);
    expect(payload.prescricoes[0]).toMatchObject({
      id: prescricoes[0]?.id,
      lembrete: LEMBRETE_PADRAO,
    });

    expect(listPedidosPendentes(ATLETA, '2026-12-03')).toHaveLength(0);
    expect(listPedidosPendentes(ATLETA, '2026-12-04')).toHaveLength(1);
    expect(listPedidosPendentes(ATLETA, '2026-12-05')).toHaveLength(0);
    expect(listPedidosPendentes(ATLETA, '2026-12-07')).toHaveLength(1);
    expect(listPedidosPendentes(ATLETA, '2027-01-04')).toHaveLength(0);
  });

  it('check-in rápido chega no app com os itens do psicólogo e some depois de respondido', async () => {
    await prescribeCheckin(
      input({
        novoModelo: { nome: 'Pós-lesão · joelho', itens: ['Dor no joelho', 'Sono', 'Humor'] },
      }),
      PRESCRICAO_DIA,
    );
    const [pedido] = listPedidosPendentes(ATLETA, '2026-12-03');
    expect(pedido?.modelo.nome).toBe('Pós-lesão · joelho');
    expect(pedido?.modelo.itens.map((item) => item.rotulo)).toEqual([
      'Dor no joelho',
      'Sono',
      'Humor',
    ]);
    expect(pedido?.lembrete).toEqual(LEMBRETE_PADRAO);

    await respondCheckin(
      {
        prescricaoId: pedido?.prescricaoId ?? '',
        dia: '2026-12-03',
        respostas: pedido?.modelo.itens.map((item) => ({ itemId: item.id, valor: 4 })) ?? [],
      },
      endOfDay('2026-12-03'),
    );
    expect(listPedidosPendentes(ATLETA, '2026-12-03')).toHaveLength(0);
  });

  it('modelo padrão: z só a partir da 11ª resposta e azul com 5 respostas seguidas em z ≤ −1,5', async () => {
    await prescribeCheckin(input({ duracaoSemanas: 8 }), PRESCRICAO_DIA);
    const [pedido] = listPedidosPendentes(ATLETA, START_KEY);
    const prescricaoId = pedido?.prescricaoId ?? '';

    const baseline = [26, 25, 27, 26, 24, 27, 26, 25, 26, 27, 25, 26];
    const lows = [14, 15, 14, 15, 14];
    const results = [];
    for (const [index, composto] of [...baseline, ...lows].entries()) {
      const dia = dayAt(index);
      results.push(
        await respondCheckin(
          { prescricaoId, dia, respostas: hooperItems(composto) },
          endOfDay(dia),
        ),
      );
    }

    expect(results.slice(0, 10).every((item) => item.zComposto === null)).toBe(true);
    expect(results[10]?.zComposto).not.toBeNull();
    expect(results.slice(0, 12).some((item) => item.geraAzul)).toBe(false);

    const lowResults = results.slice(12);
    expect(lowResults.map((item) => item.diasConsecutivosAbaixo)).toEqual([1, 2, 3, 4, 5]);
    expect(lowResults.slice(0, 4).some((item) => item.geraAzul)).toBe(false);
    const last = lowResults[4];
    expect(last?.zComposto).toBeLessThanOrEqual(-1.5);
    expect(last?.geraAzul).toBe(true);

    const azul = (await fetchAlertasAbertos()).filter(
      (alerta) => alerta.participanteId === ATLETA && alerta.nivel === 'azul',
    );
    expect(azul).toHaveLength(1);
    expect(azul[0]?.origemLabel).toBe('bem-estar abaixo do habitual · 5 respostas seguidas');

    const respondidos = getIngestLog().filter((item) => item.eventType === 'checkin.respondido');
    expect(respondidos).toHaveLength(17);
    const lastEvent = respondidos[0]?.payload as CheckinRespostaContract;
    expect(lastEvent).toMatchObject({ geraAzul: true, diasConsecutivosAbaixo: 5, composto: 14 });

    const composto = await fetchCheckinSerie({
      modeloId: HOOPER_MODELO_ID,
      medida: 'composto',
      participanteIds: [ATLETA],
    });
    expect(composto.temZAzul).toBe(true);
    expect(composto.pontos).toHaveLength(17);
    expect(composto.pontos[0]?.valor).toBe(26);
    expect(composto.zPontos).toHaveLength(7);

    const sono = await fetchCheckinSerie({
      modeloId: HOOPER_MODELO_ID,
      medida: 'sono',
      participanteIds: [ATLETA],
    });
    expect(sono.pontos[0]?.valor).toBe(6);
    expect(sono.zPontos).toHaveLength(0);
  });

  it('modelo próprio: grava por item, só média bruta, sem z nem azul', async () => {
    const { modelo, prescricoes } = await prescribeCheckin(
      input({ novoModelo: { nome: 'Viagem', itens: ['Sono', 'Energia', 'Humor'] } }),
      PRESCRICAO_DIA,
    );
    const prescricaoId = prescricoes[0]?.id ?? '';
    const [sono, energia, humor] = modelo.itens;
    expect(sono && energia && humor).toBeTruthy();
    if (!sono || !energia || !humor) return;

    const results = [];
    for (let offset = 0; offset < 5; offset += 1) {
      const dia = dayAt(offset);
      results.push(
        await respondCheckin(
          {
            prescricaoId,
            dia,
            respostas: [
              { itemId: sono.id, valor: 3 + (offset % 3) },
              { itemId: energia.id, valor: 5 },
              { itemId: humor.id, valor: 4 },
            ],
          },
          endOfDay(dia),
        ),
      );
    }

    expect(results.every((item) => item.zComposto === null && item.composto === null)).toBe(true);
    expect(results.some((item) => item.geraAzul)).toBe(false);
    expect(
      (await fetchAlertasAbertos()).some(
        (alerta) => alerta.participanteId === ATLETA && alerta.nivel === 'azul',
      ),
    ).toBe(false);

    const sources = await fetchCheckinChartSources();
    expect(sources.find((item) => item.modeloId === modelo.id)).toMatchObject({
      temZAzul: false,
      respostas: 15,
    });

    const serie = await fetchCheckinSerie({
      modeloId: modelo.id,
      medida: sono.id,
      participanteIds: [ATLETA],
    });
    expect(serie.temZAzul).toBe(false);
    expect(serie.pontos.map((point) => point.valor)).toEqual([3, 4, 5, 3, 4]);
    expect(serie.zPontos).toEqual([]);

    const snapshot = await fetchAthleteClinical(ATLETA);
    const series = snapshot?.checkins[0];
    expect(series).toMatchObject({ nome: 'Viagem', respondidos: 5 });
    expect(series?.itens.find((item) => item.id === energia.id)?.valores).toEqual([5, 5, 5, 5, 5]);

    const averages = rawAverageByItem(listAthleteCheckins(ATLETA)[0]?.respostas ?? []);
    expect(averages.get(sono.id)).toBe(3.8);
    expect(averages.get(energia.id)).toBe(5);
    expect(averages.get(humor.id)).toBe(4);
  });

  it('recusa resposta incompleta, fora da escala, repetida, futura ou fora da cadência', async () => {
    await prescribeCheckin(input({ cadencia: '3x_semana' }), PRESCRICAO_DIA);
    const [pedido] = listPedidosPendentes(ATLETA, '2026-12-04');
    const prescricaoId = pedido?.prescricaoId ?? '';
    const full = hooperItems(25);
    const now = endOfDay('2026-12-04');

    const codeOf = async (promise: Promise<unknown>) =>
      promise.then(
        () => 'ok',
        (error: unknown) => (error instanceof CheckinResponderError ? error.code : 'outro'),
      );

    expect(
      await codeOf(
        respondCheckin({ prescricaoId, dia: '2026-12-04', respostas: full.slice(0, 4) }, now),
      ),
    ).toBe('resposta_invalida');
    expect(
      await codeOf(
        respondCheckin(
          {
            prescricaoId,
            dia: '2026-12-04',
            respostas: [{ ...(full[0] as CheckinRespostaItemInput), valor: 9 }, ...full.slice(1)],
          },
          now,
        ),
      ),
    ).toBe('resposta_invalida');
    expect(
      await codeOf(
        respondCheckin(
          { prescricaoId, dia: '2026-12-05', respostas: full },
          endOfDay('2026-12-05'),
        ),
      ),
    ).toBe('fora_da_cadencia');
    expect(
      await codeOf(respondCheckin({ prescricaoId, dia: '2026-12-07', respostas: full }, now)),
    ).toBe('dia_invalido');
    expect(
      await codeOf(
        respondCheckin({ prescricaoId: 'inexistente', dia: '2026-12-04', respostas: full }, now),
      ),
    ).toBe('nao_encontrado');
    expect(
      await codeOf(respondCheckin({ prescricaoId, dia: '2026-12-04', respostas: full }, now)),
    ).toBe('ok');
    expect(
      await codeOf(respondCheckin({ prescricaoId, dia: '2026-12-04', respostas: full }, now)),
    ).toBe('ja_respondido');
  });

  it('prescrição substituída some do app e não aceita mais resposta', async () => {
    const first = await prescribeCheckin(input(), PRESCRICAO_DIA);
    const old = first.prescricoes[0]?.id ?? '';
    const second = await prescribeCheckin(input({ cadencia: 'semanal' }), PRESCRICAO_DIA);
    const pendentes = listPedidosPendentes(ATLETA, START_KEY);
    expect(pendentes.map((item) => item.prescricaoId)).not.toContain(old);
    expect(second.substituidos).toEqual([ATLETA]);
    await expect(
      respondCheckin(
        { prescricaoId: old, dia: START_KEY, respostas: hooperItems(25) },
        endOfDay(START_KEY),
      ),
    ).rejects.toMatchObject({ code: 'nao_encontrado' });
  });
});
