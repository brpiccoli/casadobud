import { describe, expect, it } from 'vitest';

import { ITEM9_PROIBIDO } from './integration.constants';
import {
  assertNoItem9Value,
  formatVinculoRevogadoBanner,
  isGrupoElegivelAgregado,
} from './integration.utils';

describe('integration.utils', () => {
  it('bloqueia chaves de item 9 no payload', () => {
    expect(() => assertNoItem9Value({ item9: 1 })).toThrow(ITEM9_PROIBIDO);
  });

  it('permite flag_item9 booleana indireta via payload sem chave proibida', () => {
    expect(() => assertNoItem9Value({ flagItem9: true, escore: 11 })).not.toThrow();
  });

  it('aplica k≥5 para agregado', () => {
    expect(isGrupoElegivelAgregado(4)).toBe(false);
    expect(isGrupoElegivelAgregado(5)).toBe(true);
  });

  it('formata banner de vínculo revogado', () => {
    expect(formatVinculoRevogadoBanner('2026-11-25T18:00:00-03:00')).toContain('Vínculo revogado');
  });
});
