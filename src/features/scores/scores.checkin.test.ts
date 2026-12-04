import { describe, expect, it } from 'vitest';

import { evaluateCheckinComposto } from './scores.checkin';

describe('scores.checkin · canônica §9.2', () => {
  it('C01 · menos de 10 respostas → insuficiente', () => {
    const result = evaluateCheckinComposto(Array(9).fill(25), 23, 0);
    expect(result.suficiente).toBe(false);
    expect(result.z).toBeNull();
    expect(result.geraAzul).toBe(false);
  });

  it('C02 · DP 0 usa piso 1,0 · z = −2', () => {
    const base = Array(10).fill(25);
    const result = evaluateCheckinComposto(base, 23, 0);
    expect(result.suficiente).toBe(true);
    expect(result.media).toBe(25);
    expect(result.dp).toBe(1);
    expect(result.z).toBe(-2);
    expect(result.respostasConsecutivasAbaixo).toBe(1);
    expect(result.geraAzul).toBe(false);
  });

  it('C03 · 5 respostas com z ≤ −1,5 geram azul', () => {
    const base = Array(10).fill(26);
    // Force mean≈26 by using flat base; with dp piso, z for 22 = (22-26)/1 = -4
    let streak = 0;
    let last = evaluateCheckinComposto(base, 22, streak);
    for (let i = 0; i < 4; i += 1) {
      streak = last.respostasConsecutivasAbaixo;
      last = evaluateCheckinComposto(base, 22, streak);
    }
    expect(last.respostasConsecutivasAbaixo).toBe(5);
    expect(last.geraAzul).toBe(true);
  });

  it('C04 · resposta acima de −1,5 zera o contador', () => {
    const base = Array(10).fill(26);
    let streak = 0;
    for (const value of [22, 22, 22]) {
      const step = evaluateCheckinComposto(base, value, streak);
      streak = step.respostasConsecutivasAbaixo;
    }
    const reset = evaluateCheckinComposto(base, 25, streak);
    expect(reset.respostasConsecutivasAbaixo).toBe(0);
    const again = evaluateCheckinComposto(base, 22, reset.respostasConsecutivasAbaixo);
    expect(again.respostasConsecutivasAbaixo).toBe(1);
  });
});
