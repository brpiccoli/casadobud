import { beforeEach, describe, expect, it } from 'vitest';

import { clearIngestLog, getIngestLog } from '@/features/integration';

import {
  fetchOverdueSurveys,
  getAlertaEventos,
  resetSurveyReminders,
  sendAllSurveyReminders,
  sendSurveyReminder,
  smhatLembreteIdempotencyKey,
  wasRemindedToday,
} from './alerts.reminders';

describe('alerts.reminders', () => {
  beforeEach(() => {
    resetSurveyReminders();
    clearIngestLog();
  });

  it('lista os 7 atletas pendentes da janela de meio', () => {
    const snapshot = fetchOverdueSurveys();
    expect(snapshot.athletes).toHaveLength(7);
    expect(snapshot.title).toBe('Pesquisas vencidas · janela de meio');
    expect(snapshot.subtitle).toContain('7 atletas ainda não responderam');
    expect(JSON.stringify(snapshot)).not.toMatch(/rastreio|gatilho|mock|RPC|outbox|companion/i);
  });

  it('bloqueia lembrete sem o app conectado', () => {
    const athlete = fetchOverdueSurveys().athletes[0]!;
    const result = sendSurveyReminder(athlete.participanteId, athlete.janelaId);
    expect(result).toEqual({ ok: false, reason: 'app_offline' });
    expect(getIngestLog()).toHaveLength(0);
  });

  it('com app conectado grava outbox e bloqueia o segundo no mesmo dia', () => {
    const now = new Date('2026-12-03T15:00:00-03:00');
    const athlete = fetchOverdueSurveys().athletes[0]!;
    const chave = smhatLembreteIdempotencyKey(athlete.janelaId, athlete.participanteId, now);

    const first = sendSurveyReminder(athlete.participanteId, athlete.janelaId, now, true);
    expect(first.ok).toBe(true);
    expect(wasRemindedToday(athlete.participanteId, athlete.janelaId, now)).toBe(true);
    expect(getIngestLog()[0]?.eventType).toBe('smhat.lembrete');
    expect(getIngestLog()[0]?.payload).toMatchObject({
      participante_id: athlete.participanteId,
      janela_id: athlete.janelaId,
      chave_idempotencia: chave,
    });
    expect(getAlertaEventos()[0]?.tipo).toBe('lembrete_enviado');

    const second = sendSurveyReminder(athlete.participanteId, athlete.janelaId, now, true);
    expect(second).toEqual({ ok: false, reason: 'already_today' });
    expect(getIngestLog().filter((row) => row.eventType === 'smhat.lembrete')).toHaveLength(1);
  });

  it('Lembrar todos respeita o limite diário', () => {
    const snapshot = fetchOverdueSurveys();
    const ids = snapshot.athletes.map((athlete) => athlete.participanteId);
    const first = sendAllSurveyReminders(snapshot.janelaId, ids, new Date(), true);
    expect(first.sent).toBe(7);
    expect(ids.every((id) => wasRemindedToday(id, snapshot.janelaId))).toBe(true);

    const second = sendAllSurveyReminders(snapshot.janelaId, ids, new Date(), true);
    expect(second.sent).toBe(0);
    expect(second.skipped).toBe(7);
  });
});
