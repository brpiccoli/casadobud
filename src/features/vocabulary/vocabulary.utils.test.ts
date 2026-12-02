import { describe, expect, it } from 'vitest';

import {
  resolveVocabularyTokens,
  translateTerm,
  vocabularyForTipo,
} from './vocabulary.utils';

describe('vocabulary.utils', () => {
  it('usa termos esportivos para clube', () => {
    const map = vocabularyForTipo('clube');
    expect(translateTerm(map, 'participante', { plural: true })).toBe('atletas');
    expect(translateTerm(map, 'conjunto')).toBe('elenco');
  });

  it('usa termos neutros para empresa', () => {
    const map = vocabularyForTipo('empresa');
    expect(translateTerm(map, 'participante', { plural: true })).toBe('participantes');
    expect(translateTerm(map, 'conjunto')).toBe('todos os participantes');
    expect(translateTerm(map, 'grupo')).toBe('grupo');
  });

  it('resolve tokens em títulos', () => {
    const map = vocabularyForTipo('clube');
    expect(resolveVocabularyTokens('Saúde do {conjunto} (30 dias)', map)).toBe(
      'Saúde do elenco (30 dias)',
    );
  });
});
