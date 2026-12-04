import { describe, expect, it } from 'vitest';

import { buildSmhatEscore, scoreAssq, scoreEdeqs, scoreSum } from './scores.smhat';

describe('scores.smhat · canônica §9.1', () => {
  it('S01 GAD-7 9 · leve · flag false', () => {
    const escore = scoreSum([1, 1, 1, 2, 2, 1, 1]);
    expect(buildSmhatEscore('gad7', escore)).toMatchObject({
      escore: 9,
      banda: 'leve',
      flagPositivo: false,
      corte: 10,
    });
  });

  it('S02 GAD-7 10 · moderada · flag true', () => {
    const escore = scoreSum([2, 1, 1, 2, 2, 1, 1]);
    expect(buildSmhatEscore('gad7', escore)).toMatchObject({
      escore: 10,
      banda: 'moderada',
      flagPositivo: true,
    });
  });

  it('S05 PHQ-9 com item 9 = 1 · escore 9 · flag false (vermelho é outro caminho)', () => {
    const escore = scoreSum([1, 1, 1, 1, 1, 1, 1, 1, 1]);
    expect(buildSmhatEscore('phq9', escore)).toMatchObject({
      escore: 9,
      banda: 'leve',
      flagPositivo: false,
    });
  });

  it('S09–S12 ASSQ chave Bender 2018', () => {
    expect(scoreAssq([2, 2, 1, 1, 0])).toBe(6);
    expect(buildSmhatEscore('assq', 6)).toMatchObject({ banda: 'leve', flagPositivo: false });

    expect(scoreAssq([1, 3, 1, 1, 0])).toBe(8);
    expect(buildSmhatEscore('assq', 8)).toMatchObject({ banda: 'moderado', flagPositivo: true });

    expect(scoreAssq([0, 4, 3, 3, 3])).toBe(17);
    expect(buildSmhatEscore('assq', 17)).toMatchObject({ banda: 'severo', flagPositivo: true });

    expect(scoreAssq([4, 0, 0, 0, 0])).toBe(0);
    expect(buildSmhatEscore('assq', 0)).toMatchObject({ banda: 'nenhum', flagPositivo: false });
  });

  it('S13 EDE-QS item 10 zerado quando item 9 = 0', () => {
    // itens 1–8 = 1; item 9 = 0 → item 10 força 0; 11–12 = 2 → 8+0+0+4 = 12
    const itens = [1, 1, 1, 1, 1, 1, 1, 1, 0, 2, 2, 2];
    expect(scoreEdeqs(itens)).toBe(12);
    expect(buildSmhatEscore('edeqs', 12).flagPositivo).toBe(false);
  });
});
