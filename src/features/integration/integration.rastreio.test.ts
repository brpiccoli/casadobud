import { beforeEach, describe, expect, it } from 'vitest';

import { MOCK_RASTREIOS } from './integration.mocks';
import { clearIngestLog, ingestRastreioUpdate } from './integration.ingest';

describe('ingestRastreioUpdate', () => {
  beforeEach(() => clearIngestLog());

  it('rastreio positivo não cria alerta âmbar', () => {
    const base = MOCK_RASTREIOS[0];
    expect(base).toBeDefined();
    if (!base) return;

    const result = ingestRastreioUpdate({
      ...base,
      status: 'concluido',
      positivo: true,
      escore: 12,
    });

    expect(result.createdAlertaId).toBeUndefined();
    expect(result.message).not.toMatch(/âmbar/i);
  });
});
