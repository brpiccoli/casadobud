import { CLUBE_DEMO_PARTICIPANTES } from '@/features/alerts/alerts.mocks';
import { getInitials } from '@/features/profile/profile.utils';

import { CHECKIN_CADENCE_LABEL } from './roster.constants';
import type { RosterAthlete, RosterSmhatState } from './roster.types';

const MS_PER_DAY = 86_400_000;
const CHECKIN_CYCLE_DAYS = 28;

interface RosterSeedExtra {
  desdeDias: number;
  ultimoUsoDias: number | null;
  janela: RosterSmhatState | null;
}

/** Mesma ordem de `CLUBE_DEMO_PARTICIPANTES` (23 atletas). */
const ROSTER_SEED_EXTRAS: RosterSeedExtra[] = [
  { desdeDias: 330, ultimoUsoDias: 0, janela: 'concluida' },
  { desdeDias: 280, ultimoUsoDias: 1, janela: 'pendente' },
  { desdeDias: 400, ultimoUsoDias: 6, janela: 'concluida' },
  { desdeDias: 150, ultimoUsoDias: 2, janela: 'vencida' },
  { desdeDias: 220, ultimoUsoDias: 9, janela: 'concluida' },
  { desdeDias: 90, ultimoUsoDias: 2, janela: 'pendente' },
  { desdeDias: 45, ultimoUsoDias: 1, janela: 'concluida' },
  { desdeDias: 200, ultimoUsoDias: 0, janela: 'concluida' },
  { desdeDias: 310, ultimoUsoDias: 1, janela: 'pendente' },
  { desdeDias: 260, ultimoUsoDias: 4, janela: 'concluida' },
  { desdeDias: 120, ultimoUsoDias: 3, janela: 'concluida' },
  { desdeDias: 180, ultimoUsoDias: 0, janela: 'concluida' },
  { desdeDias: 95, ultimoUsoDias: 2, janela: 'concluida' },
  { desdeDias: 140, ultimoUsoDias: 13, janela: 'vencida' },
  { desdeDias: 60, ultimoUsoDias: 1, janela: null },
  { desdeDias: 30, ultimoUsoDias: 0, janela: 'concluida' },
  { desdeDias: 250, ultimoUsoDias: 3, janela: 'concluida' },
  { desdeDias: 170, ultimoUsoDias: 2, janela: 'pendente' },
  { desdeDias: 75, ultimoUsoDias: 7, janela: 'concluida' },
  { desdeDias: 20, ultimoUsoDias: 0, janela: 'concluida' },
  { desdeDias: 110, ultimoUsoDias: 1, janela: 'vencida' },
  { desdeDias: 55, ultimoUsoDias: 10, janela: 'concluida' },
  { desdeDias: 15, ultimoUsoDias: null, janela: null },
];

function daysAgo(now: Date, days: number): string {
  return new Date(now.getTime() - days * MS_PER_DAY).toISOString();
}

export function buildRosterSeed(now: Date): RosterAthlete[] {
  return CLUBE_DEMO_PARTICIPANTES.map((participante, index) => {
    const extra = ROSTER_SEED_EXTRAS[index];
    return {
      id: participante.id,
      nome: participante.nomeCurto,
      iniciais: getInitials(participante.nome),
      categoria: participante.categoria,
      desde: daysAgo(now, extra.desdeDias),
      ultimoUso: extra.ultimoUsoDias === null ? null : daysAgo(now, extra.ultimoUsoDias),
      janela: extra.janela ? { nome: 'Meio', estado: extra.janela } : null,
      checkin: participante.prescricaoAtiva
        ? {
            cadencia: CHECKIN_CADENCE_LABEL,
            feitos: Math.min(participante.checkinsCount, CHECKIN_CYCLE_DAYS),
            total: CHECKIN_CYCLE_DAYS,
          }
        : null,
    };
  });
}
