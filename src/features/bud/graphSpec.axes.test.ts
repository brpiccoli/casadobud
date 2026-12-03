import { describe, expect, it } from 'vitest';

import { buildTestSpec } from './bud.testUtils';
import {
  axisVocabularyFor,
  defaultAxisLabels,
  followAxisChanges,
  needsAxes,
  validateAxes,
  withDefaultAxes,
} from './graphSpec.axes';
import { applyGraphPatch, hashGraphSpec } from './graphSpec.utils';

const VOCABULARY = axisVocabularyFor('clube');

describe('nomes dos eixos', () => {
  it('só linha, barras e área precisam de eixos', () => {
    expect(needsAxes('linha')).toBe(true);
    expect(needsAxes('barras')).toBe(true);
    expect(needsAxes('area')).toBe(true);
    expect(needsAxes('donut')).toBe(false);
    expect(needsAxes('kpi')).toBe(false);
  });

  it('o padrão vem da métrica e do agrupamento', () => {
    expect(defaultAxisLabels(buildTestSpec({ metrica: 'sono' }), VOCABULARY)).toEqual({
      x: 'Dia da semana',
      y: 'Sono (horas)',
    });
    expect(defaultAxisLabels(buildTestSpec({ agrupamento: 'atleta' }), VOCABULARY).x).toBe(
      VOCABULARY.participante,
    );
  });

  it('preenche só o que faltou e respeita o que a pessoa escreveu', () => {
    const filled = withDefaultAxes(
      buildTestSpec({ eixo_x: { rotulo: 'Quando' }, eixo_y: undefined }),
      VOCABULARY,
    );

    expect(filled.eixo_x?.rotulo).toBe('Quando');
    expect(filled.eixo_y?.rotulo).toBe('Check-ins');
  });

  it('recusa eixo em branco ou grande demais, e não exige em donut', () => {
    expect(validateAxes(buildTestSpec({ eixo_y: { rotulo: '   ' } })).ok).toBe(false);
    expect(validateAxes(buildTestSpec({ eixo_x: { rotulo: 'a'.repeat(41) } })).ok).toBe(false);
    expect(
      validateAxes(buildTestSpec({ tipo: 'donut', eixo_x: undefined, eixo_y: undefined })).ok,
    ).toBe(true);
  });

  it('o rótulo automático acompanha a métrica; o escrito à mão fica', () => {
    const previous = buildTestSpec();
    const next = { ...previous, metrica: 'sono' as const };

    expect(followAxisChanges(previous, next, {}, VOCABULARY).eixo_y?.rotulo).toBe('Sono (horas)');

    const custom = buildTestSpec({ eixo_y: { rotulo: 'Minha medida' } });
    const adjusted = applyGraphPatch(custom, { metrica: 'sono' }, { keepTitle: true });
    expect(adjusted.eixo_y?.rotulo).toBe('Minha medida');
  });
});

describe('identidade do pedido', () => {
  it('ignora id, versão e série, mas muda com os eixos', () => {
    const base = buildTestSpec();

    expect(hashGraphSpec({ ...base, id: 'outro', versao: 4, series: [] })).toBe(
      hashGraphSpec(base),
    );
    expect(hashGraphSpec({ ...base, eixo_y: { rotulo: 'Outro nome' } })).not.toBe(
      hashGraphSpec(base),
    );
  });
});
