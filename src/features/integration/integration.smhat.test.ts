import { beforeEach, describe, expect, it } from 'vitest';

import { clearIngestLog, enqueueOutboundPedido, getIngestLog } from './integration.ingest';
import {
  MOCK_SMHAT_JANELAS,
  MOCK_SMHAT_RESPOSTAS,
  appendSmhatJanelas,
  getSmhatJanelasStore,
  resetSmhatJanelasStore,
} from './integration.mocks';
import { assertNoItem9Value, smhatRespostaForUi } from './integration.utils';

describe('SMHAT2 integração · contrato casadobud', () => {
  beforeEach(() => {
    clearIngestLog();
    resetSmhatJanelasStore();
  });

  it('outbox smhat.enviada carrega lote e janelas sem rastreio', () => {
    enqueueOutboundPedido('smhat.enviada', {
      lote_id: 'lote-1',
      nome: 'Meio',
      janelas: [{ janela_id: 'j1', participante_id: 'atl-1' }],
    });
    const row = getIngestLog()[0];
    expect(row?.eventType).toBe('smhat.enviada');
    expect(row?.flowId).toBe('smhat2_clube');
    expect(JSON.stringify(getIngestLog())).not.toMatch(/rastreio|gatilho|janela_aberta/i);
  });

  it('janelas do mesmo lote compartilham loteId', () => {
    const loteId = 'lote-teste';
    appendSmhatJanelas([
      {
        id: 'j-a',
        loteId,
        participanteId: 'atl-a',
        nome: 'Fim',
        abreEm: '2026-12-03T12:00:00.000Z',
        fechaEm: '2026-12-10T12:00:00.000Z',
        lembrete: { modo: 'diario', maximo: 7 },
        status: 'aberta',
      },
      {
        id: 'j-b',
        loteId,
        participanteId: 'atl-b',
        nome: 'Fim',
        abreEm: '2026-12-03T12:00:00.000Z',
        fechaEm: '2026-12-10T12:00:00.000Z',
        lembrete: { modo: 'diario', maximo: 7 },
        status: 'aberta',
      },
    ]);
    const lote = getSmhatJanelasStore().filter((row) => row.loteId === loteId);
    expect(lote).toHaveLength(2);
    expect(lote.every((row) => row.nome === 'Fim')).toBe(true);
  });

  it('seed de janela não usa tipo gatilho/clínica', () => {
    expect(JSON.stringify(MOCK_SMHAT_JANELAS)).not.toMatch(/gatilho|clinica/i);
    expect(MOCK_SMHAT_JANELAS.every((row) => Boolean(row.loteId && row.nome))).toBe(true);
  });

  it('UI serializa resposta sem valor do item 9', () => {
    const row = MOCK_SMHAT_RESPOSTAS.find((item) => item.flagItem9)!;
    expect(row).toBeTruthy();
    const safe = smhatRespostaForUi(row);
    expect(safe.flagItem9).toBe(true);
    expect(() => assertNoItem9Value({ item9: 2 })).toThrow();
  });
});
