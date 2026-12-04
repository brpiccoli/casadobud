import { describe, expect, it } from 'vitest';

import {
  detectarAlerta,
  encerrarAlerta,
  formatDeteccoesLabel,
  formatReabertoChip,
} from './scores.alerts';
import type { AlertaSnapshot } from './scores.types';

function emptyStore() {
  return {
    store: new Map<string, AlertaSnapshot>(),
    origem: new Map<string, string>(),
  };
}

describe('scores.alerts · canônica §6.3 / §9.3', () => {
  it('A01–A02 · vermelho encerrado reabre com reaberto_de', () => {
    const { store, origem } = emptyStore();
    const first = detectarAlerta(store, origem, {
      participanteId: 'rafael',
      nivel: 'vermelho',
      origemTipo: 'smhat_item9',
      origemId: 'janela-18-11',
      motivo: { texto: 'Sinal de segurança na pesquisa Pré-temporada' },
      agora: new Date('2025-11-18T10:00:00Z'),
    });
    expect(first.acao).toBe('criado');
    encerrarAlerta(store, first.alertaId!, 'encerrado', new Date('2025-11-20T18:00:00Z'));

    const second = detectarAlerta(store, origem, {
      participanteId: 'rafael',
      nivel: 'vermelho',
      origemTipo: 'smhat_item9',
      origemId: 'janela-04-12',
      motivo: { texto: 'Sinal de segurança na pesquisa Meio' },
      agora: new Date('2025-12-04T12:00:00Z'),
    });

    expect(second.acao).toBe('reaberto');
    expect(second.alerta?.reabertoDe).toBe(first.alertaId);
    expect(second.alerta?.reaberturaN).toBe(1);
    expect(formatReabertoChip(second.alerta!.reaberturaN)).toBe('Reaberto · 1ª vez');
  });

  it('A03 · alerta aberto recebe bump de detecções', () => {
    const { store, origem } = emptyStore();
    const first = detectarAlerta(store, origem, {
      participanteId: 'rafael',
      nivel: 'vermelho',
      origemTipo: 'smhat_item9',
      origemId: 'j1',
      motivo: { texto: 'a' },
    });
    const bump = detectarAlerta(store, origem, {
      participanteId: 'rafael',
      nivel: 'vermelho',
      origemTipo: 'smhat_item9',
      origemId: 'j2',
      motivo: { texto: 'b' },
    });
    expect(bump.acao).toBe('bump');
    expect(bump.alertaId).toBe(first.alertaId);
    expect(bump.alerta?.deteccoes).toBe(2);
    expect(formatDeteccoesLabel(2)).toBe('2 detecções');
  });

  it('A04 · mesma origem_id é idempotente', () => {
    const { store, origem } = emptyStore();
    const first = detectarAlerta(store, origem, {
      participanteId: 'x',
      nivel: 'vermelho',
      origemTipo: 'smhat_item9',
      origemId: 'same',
      motivo: {},
    });
    const again = detectarAlerta(store, origem, {
      participanteId: 'x',
      nivel: 'vermelho',
      origemTipo: 'smhat_item9',
      origemId: 'same',
      motivo: {},
    });
    expect(again.acao).toBe('idempotente');
    expect(again.alerta?.deteccoes).toBe(1);
    expect(again.alertaId).toBe(first.alertaId);
  });

  it('A07 · vermelho falso_positivo reabre no mesmo dia sem carência', () => {
    const { store, origem } = emptyStore();
    const first = detectarAlerta(store, origem, {
      participanteId: 'x',
      nivel: 'vermelho',
      origemTipo: 'risco_chat',
      origemId: 'sinal-10h',
      motivo: {},
      agora: new Date('2025-12-04T10:00:00Z'),
    });
    encerrarAlerta(store, first.alertaId!, 'falso_positivo', new Date('2025-12-04T10:05:00Z'));

    const second = detectarAlerta(store, origem, {
      participanteId: 'x',
      nivel: 'vermelho',
      origemTipo: 'risco_chat',
      origemId: 'sinal-15h',
      motivo: {},
      agora: new Date('2025-12-04T15:00:00Z'),
    });
    expect(second.acao).toBe('reaberto');
    expect(second.alerta?.reaberturaN).toBe(1);
  });

  it('C07 · azul falso_positivo respeita carência de 14 dias', () => {
    const { store, origem } = emptyStore();
    const first = detectarAlerta(store, origem, {
      participanteId: 'bruno',
      nivel: 'azul',
      origemTipo: 'checkin_tendencia',
      origemId: 'r-old',
      motivo: {},
      agora: new Date('2025-10-10T12:00:00Z'),
    });
    encerrarAlerta(store, first.alertaId!, 'falso_positivo', new Date('2025-10-15T12:00:00Z'));

    const during = detectarAlerta(store, origem, {
      participanteId: 'bruno',
      nivel: 'azul',
      origemTipo: 'checkin_tendencia',
      origemId: 'r-22',
      motivo: {},
      agora: new Date('2025-10-22T12:00:00Z'),
    });
    expect(during.acao).toBe('carencia');
    expect(during.alertaId).toBeNull();

    const after = detectarAlerta(store, origem, {
      participanteId: 'bruno',
      nivel: 'azul',
      origemTipo: 'checkin_tendencia',
      origemId: 'r-29',
      motivo: {},
      agora: new Date('2025-10-30T12:00:00Z'),
    });
    expect(after.acao).toBe('reaberto');
    expect(after.alerta?.reaberturaN).toBe(1);
  });
});
