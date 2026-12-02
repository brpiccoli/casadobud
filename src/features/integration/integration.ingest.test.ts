import { beforeEach, describe, expect, it } from 'vitest';

import {
  clearIngestLog,
  getIngestLog,
  ingestSinalRisco,
  ingestSmhatResposta,
} from './integration.ingest';
import { MOCK_SINAIS_RISCO, MOCK_SMHAT_RESPOSTAS } from './integration.mocks';

describe('integration.ingest', () => {
  beforeEach(() => {
    clearIngestLog();
  });

  it('item9 positivo cria alerta sem expor conteúdo de conversa', () => {
    const row = MOCK_SMHAT_RESPOSTAS.find((item) => item.flagItem9);
    expect(row).toBeTruthy();
    const result = ingestSmhatResposta(row!);
    expect(result.includesConversationContent).toBe(false);
    expect(result.createdAlertaId).toBeTruthy();
    expect(getIngestLog()[0]?.eventType).toBe('smhat.item9_positivo');
  });

  it('risco chat nunca carrega texto da conversa no log', () => {
    const sinal = MOCK_SINAIS_RISCO[0]!;
    const result = ingestSinalRisco(sinal);
    expect(result.includesConversationContent).toBe(false);
    const payload = getIngestLog()[0]?.payload as Record<string, unknown>;
    expect(payload).not.toHaveProperty('conteudo');
    expect(payload).not.toHaveProperty('mensagem');
    expect(payload).not.toHaveProperty('texto');
  });
});
