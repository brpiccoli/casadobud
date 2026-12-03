import { describe, expect, it } from 'vitest';

import { LEMBRETE_PADRAO } from './checkins.constants';
import type { PrescribeCheckinInput } from './checkins.types';
import {
  buildCustomItems,
  buildStartDateOptions,
  addDaysToKey,
  combineStart,
  computeComposto,
  computeFim,
  computeZComposto,
  consecutiveBelowBaseline,
  diasSemanaFor,
  estimateSeconds,
  isDayInCadence,
  itemsLabel,
  modeloSummary,
  rawAverageByItem,
  reminderSchedule,
  scheduledDays,
  shouldCreateAzul,
  startPillLabel,
  validatePrescribe,
} from './checkins.utils';

const NOW = new Date(2026, 11, 3, 12, 0);

function baseInput(overrides: Partial<PrescribeCheckinInput> = {}): PrescribeCheckinInput {
  return {
    modeloId: 'hooper',
    novoModelo: null,
    alvo: { tipo: 'categoria', categoria: 'Sub-17' },
    inicio: new Date(2026, 11, 3, 9, 0).toISOString(),
    cadencia: 'diario',
    duracaoSemanas: 4,
    contexto: 'pos_lesao',
    contextoOutro: '',
    lembrete: LEMBRETE_PADRAO,
    ...overrides,
  };
}

describe('checkins.utils', () => {
  it('estima 45 seg para 5 itens e 30 seg para 3 itens', () => {
    expect(estimateSeconds(5)).toBe(45);
    expect(estimateSeconds(3)).toBe(30);
  });

  it('descreve os itens como o atleta vê', () => {
    expect(itemsLabel(['Sono', 'Fadiga', 'Dor'])).toBe('Sono, fadiga, dor');
    expect(itemsLabel(['Dor no joelho hoje', 'Confiança para treinar'])).toBe(
      'Dor no joelho hoje, confiança para treinar',
    );
    expect(modeloSummary({ itens: buildCustomItems(['Sono', 'Humor']) })).toBe(
      '2 itens · 20 seg · sono, humor',
    );
  });

  it('dias da semana: 3× = seg, qua, sex; semanal = seg', () => {
    expect(diasSemanaFor('3x_semana')).toEqual([1, 3, 5]);
    expect(diasSemanaFor('semanal')).toEqual([1]);
    expect(diasSemanaFor('diario')).toHaveLength(7);
  });

  it('fim = início + semanas × 7 dias', () => {
    const inicio = new Date(2026, 11, 3, 9, 0).toISOString();
    const diff = new Date(computeFim(inicio, 4)).getTime() - new Date(inicio).getTime();
    expect(diff).toBe(28 * 24 * 60 * 60 * 1000);
  });

  it('conta os dias previstos de resposta', () => {
    const prescricao = {
      inicio: new Date(2026, 11, 7, 9, 0).toISOString(),
      fim: new Date(2026, 11, 7 + 28, 9, 0).toISOString(),
      diasSemana: [1, 3, 5],
    };
    expect(scheduledDays(prescricao)).toBe(12);
    expect(scheduledDays(prescricao, new Date(2026, 11, 10, 8, 0))).toBe(2);
  });

  it('lembrete 09h00 / 4 h / máx. 3 gera pushes às 09h, 13h e 17h', () => {
    expect(reminderSchedule(LEMBRETE_PADRAO)).toEqual(['09:00', '13:00', '17:00']);
    expect(reminderSchedule({ horario: '20:00', repetirACadaH: 6, maxPorDia: 3 })).toEqual([
      '20:00',
    ]);
  });

  it('rotula o início em Hoje, Amanhã ou data', () => {
    expect(startPillLabel('2026-12-03', '09:00', NOW)).toBe('Hoje · 09:00');
    expect(startPillLabel('2026-12-04', '09:00', NOW)).toBe('Amanhã · 09:00');
    expect(startPillLabel('2026-12-08', '09:00', NOW)).toBe('8 dez · 09:00');
    expect(buildStartDateOptions(NOW)[0]).toEqual({ id: '2026-12-03', label: 'Hoje, 3 dez' });
    expect(combineStart('2026-12-03', '25:00')).toBeNull();
  });

  it('valida a prescrição padrão e bloqueia combinações inválidas', () => {
    expect(validatePrescribe(baseInput(), 12, NOW)).toEqual([]);
    expect(validatePrescribe(baseInput(), 0, NOW)).toContain('sem_destinatarios');
    expect(
      validatePrescribe(baseInput({ inicio: new Date(2026, 11, 1, 9).toISOString() }), 1, NOW),
    ).toContain('inicio_invalido');
    expect(validatePrescribe(baseInput({ contexto: 'outro' }), 1, NOW)).toContain(
      'contexto_outro_obrigatorio',
    );
    expect(
      validatePrescribe(baseInput({ contexto: 'outro', contextoOutro: 'Concentração' }), 1, NOW),
    ).toEqual([]);
    expect(
      validatePrescribe(baseInput({ lembrete: { ...LEMBRETE_PADRAO, horario: '9h' } }), 1, NOW),
    ).toContain('lembrete_invalido');
  });

  it('check-in rápido exige nome e de 1 a 7 itens', () => {
    const custom = (nome: string, itens: string[]) =>
      validatePrescribe(baseInput({ novoModelo: { nome, itens } }), 1, NOW);
    expect(custom('Pós-lesão', ['Dor', '', 'Sono'])).toEqual([]);
    expect(custom('', ['Dor'])).toContain('modelo_invalido');
    expect(custom('Pós-lesão', ['', '  '])).toContain('itens_invalidos');
    expect(
      custom(
        'Pós-lesão',
        Array.from({ length: 8 }, (_, i) => `Item ${i}`),
      ),
    ).toContain('itens_invalidos');
  });

  it('modelo personalizado mostra média bruta por item', () => {
    const rows = [
      { itemId: 'dor', valor: 4 },
      { itemId: 'dor', valor: 5 },
      { itemId: 'sono', valor: 6 },
    ].map((row) => ({
      ...row,
      prescricaoId: 'p1',
      modeloId: 'm1',
      participanteId: 'a1',
      data: '2026-12-03',
    }));
    const averages = rawAverageByItem(rows);
    expect(averages.get('dor')).toBe(4.5);
    expect(averages.get('sono')).toBe(6);
  });

  it('composto soma os 5 itens (5 a 35)', () => {
    expect(computeComposto([4, 5, 4, 5, 4])).toBe(22);
  });

  it('z só existe com ao menos 10 respostas na base e com variação', () => {
    const base = [26, 25, 27, 26, 24, 27, 26, 25, 26, 27];
    expect(computeZComposto(14, base.slice(0, 9))).toBeNull();
    expect(
      computeZComposto(
        14,
        Array.from({ length: 10 }, () => 26),
      ),
    ).toBeNull();
    const z = computeZComposto(14, base);
    expect(z).not.toBeNull();
    expect(z ?? 0).toBeLessThan(-1.5);
    expect(computeZComposto(26, base)).toBeCloseTo(0, 0);
  });

  it('conta respostas seguidas abaixo da base e zera quando uma delas quebra a sequência', () => {
    expect(consecutiveBelowBaseline(-2, [-1.6, -1.8, -2.1, -3])).toBe(5);
    expect(consecutiveBelowBaseline(-2, [-1.6, 0.4, -2.1, -3])).toBe(2);
    expect(consecutiveBelowBaseline(-2, [-1.6, null, -2.1])).toBe(2);
    expect(consecutiveBelowBaseline(-1.4, [-2, -2, -2, -2])).toBe(0);
    expect(consecutiveBelowBaseline(null, [-2, -2])).toBe(0);
    expect(shouldCreateAzul(4)).toBe(false);
    expect(shouldCreateAzul(5)).toBe(true);
  });

  it('o dia precisa cair na cadência e dentro de início → fim', () => {
    const prescricao = {
      inicio: new Date(2026, 11, 3, 9, 0).toISOString(),
      fim: computeFim(new Date(2026, 11, 3, 9, 0).toISOString(), 4),
      diasSemana: [1, 3, 5],
    };
    expect(addDaysToKey('2026-12-30', 3)).toBe('2027-01-02');
    expect(isDayInCadence(prescricao, '2026-12-04')).toBe(true);
    expect(isDayInCadence(prescricao, '2026-12-05')).toBe(false);
    expect(isDayInCadence(prescricao, '2026-12-02')).toBe(false);
    expect(isDayInCadence(prescricao, '2026-12-31')).toBe(false);
    expect(isDayInCadence(prescricao, '2026-12-30')).toBe(true);
  });
});
