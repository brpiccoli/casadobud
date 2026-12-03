import {
  COMPANION_APP_CONNECTED,
  enqueueOutboundPedido,
} from '@/features/integration';
import { getInitials } from '@/features/profile/profile.utils';

import { CLUBE_DEMO_PARTICIPANTES } from './alerts.mocks';
import type {
  AlertaEventoMock,
  OverdueSurveyAthlete,
  OverdueSurveysSnapshot,
  SurveyReminderFailure,
  SurveyReminderResult,
} from './alerts.types';

/** Janela de meio do Clube Demo (70% concluída → 7 pendentes). */
export const CLUBE_DEMO_JANELA_MEIO_ID = 'janela-meio-demo';

const OVERDUE_SEED: Array<{
  participanteId: string;
  atrasoDias: number;
}> = [
  { participanteId: 'atl-s17-04', atrasoDias: 6 },
  { participanteId: 'atl-s17-05', atrasoDias: 4 },
  { participanteId: 'atl-s17-06', atrasoDias: 2 },
  { participanteId: 'atl-s17-07', atrasoDias: 1 },
  { participanteId: 'atl-s17-08', atrasoDias: 3 },
  { participanteId: 'atl-s20-01', atrasoDias: 5 },
  { participanteId: 'atl-s20-02', atrasoDias: 2 },
];

/** Chave de idempotência: smhat:{janela_id}:{participante_id}:{dia} */
const remindedKeys = new Map<string, true>();
const alertaEventos: AlertaEventoMock[] = [];

function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function smhatLembreteIdempotencyKey(
  janelaId: string,
  participanteId: string,
  now = new Date(),
): string {
  return `smhat:${janelaId}:${participanteId}:${dayKey(now)}`;
}

function atrasoLabel(dias: number): string {
  if (dias === 1) return '1 dia de atraso';
  return `${dias} dias de atraso`;
}

function buildAthlete(row: (typeof OVERDUE_SEED)[number]): OverdueSurveyAthlete | null {
  const participante = CLUBE_DEMO_PARTICIPANTES.find((item) => item.id === row.participanteId);
  if (!participante) return null;
  return {
    id: `overdue-${participante.id}`,
    participanteId: participante.id,
    janelaId: CLUBE_DEMO_JANELA_MEIO_ID,
    nome: participante.nomeCurto,
    iniciais: getInitials(participante.nome),
    categoria: participante.categoria,
    atrasoDias: row.atrasoDias,
    atrasoLabel: atrasoLabel(row.atrasoDias),
  };
}

export function resetSurveyReminders(): void {
  remindedKeys.clear();
  alertaEventos.length = 0;
}

export function getAlertaEventos(): readonly AlertaEventoMock[] {
  return alertaEventos;
}

export function wasRemindedToday(
  participanteId: string,
  janelaId = CLUBE_DEMO_JANELA_MEIO_ID,
  now = new Date(),
): boolean {
  return remindedKeys.has(smhatLembreteIdempotencyKey(janelaId, participanteId, now));
}

/** Seed Clube Demo · 7 pendentes da janela de meio (30%). */
export function fetchOverdueSurveys(now = new Date()): OverdueSurveysSnapshot {
  void now;
  const athletes = OVERDUE_SEED.map(buildAthlete).filter(
    (item): item is OverdueSurveyAthlete => item !== null,
  );
  const fechaEmDias = 5;
  return {
    janelaId: CLUBE_DEMO_JANELA_MEIO_ID,
    janelaNome: 'janela de meio',
    title: 'Pesquisas vencidas · janela de meio',
    subtitle: `${athletes.length} atletas ainda não responderam · fecha em ${fechaEmDias} dias`,
    fechaEmDias,
    athletes,
  };
}

export function sendSurveyReminder(
  participanteId: string,
  janelaId: string,
  now = new Date(),
  appConnected = COMPANION_APP_CONNECTED,
): SurveyReminderResult {
  if (!appConnected) {
    return { ok: false, reason: 'app_offline' };
  }
  const chave = smhatLembreteIdempotencyKey(janelaId, participanteId, now);
  if (remindedKeys.has(chave)) {
    return { ok: false, reason: 'already_today' };
  }

  enqueueOutboundPedido('smhat.lembrete', {
    participante_id: participanteId,
    janela_id: janelaId,
    chave_idempotencia: chave,
  });
  remindedKeys.set(chave, true);
  alertaEventos.unshift({
    tipo: 'lembrete_enviado',
    participanteId,
    janelaId,
    em: now.toISOString(),
  });
  return { ok: true };
}

export function sendAllSurveyReminders(
  janelaId: string,
  participanteIds: string[],
  now = new Date(),
  appConnected = COMPANION_APP_CONNECTED,
): { sent: number; skipped: number; reason?: SurveyReminderFailure } {
  if (!appConnected) {
    return { sent: 0, skipped: participanteIds.length, reason: 'app_offline' };
  }

  let sent = 0;
  let skipped = 0;
  for (const participanteId of participanteIds) {
    const result = sendSurveyReminder(participanteId, janelaId, now, appConnected);
    if (result.ok) sent += 1;
    else skipped += 1;
  }
  return { sent, skipped };
}
