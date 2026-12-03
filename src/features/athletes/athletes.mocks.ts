import type { AlertaSeed, ParticipanteSeed } from '@/features/alerts/alerts.types';

import { BASELINE_MIN_CHECKINS } from './athletes.constants';
import type {
  AthleteBaseline,
  AthleteCheckinSeries,
  AthleteClinicalSnapshot,
  AthleteIntervention,
  AthleteRadarPoint,
  AthleteTimelinePoint,
} from './athletes.types';
import { formatDayMonth } from './athletes.utils';

const RAFAEL_ID = 'atl-s17-03';
const JOAO_ID = 'atl-s17-01';

const DEFAULT_TIMELINE: AthleteTimelinePoint[] = [
  { id: 'j1', label: 'Pré · fev', phq9: 8, gad7: 6 },
  { id: 'j2', label: 'Meio · jun', phq9: 9, gad7: 7 },
];

const RAFAEL_TIMELINE: AthleteTimelinePoint[] = [
  { id: 'j1', label: 'Pré · fev', phq9: 6, gad7: 5 },
  { id: 'j2', label: 'Meio · jun', phq9: 7, gad7: 6 },
  { id: 'j3', label: 'Outra · ago', phq9: 14, gad7: 9 },
  { id: 'j4', label: 'Fim · out', phq9: 11, gad7: 8 },
];

const DEFAULT_RADAR: AthleteRadarPoint[] = [
  { dominio: 'Ansiedade', atual: 62, anterior: 48 },
  { dominio: 'Depressão', atual: 55, anterior: 40 },
  { dominio: 'Sono', atual: 70, anterior: 52 },
  { dominio: 'Alimentação', atual: 30, anterior: 28 },
  { dominio: 'Álcool', atual: 40, anterior: 35 },
  { dominio: 'Substâncias', atual: 25, anterior: 20 },
  { dominio: 'TEPT', atual: 22, anterior: 18 },
];

/** 21 dias de base (média ≈ 24,2 · DP ≈ 1,5) e 6 dias abaixo (z ≈ −1,8). */
const RAFAEL_BASELINE_SERIES = [
  25, 24, 26, 23, 25, 27, 23, 24, 25, 26, 22, 24, 23, 25, 26, 24, 22, 25, 23, 24, 26, 22, 22, 21.5,
  22, 21, 21.5, 21.5,
];

function daysAgo(now: Date, days: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
}

function steadySeries(length: number, seed: number): number[] {
  return Array.from(
    { length },
    (_, index) => Math.round((24 + Math.sin(index * 1.7 + seed) * 2) * 10) / 10,
  );
}

function buildBaseline(participante: ParticipanteSeed, now: Date): AthleteBaseline {
  const ready = participante.checkinsCount >= BASELINE_MIN_CHECKINS;
  if (!ready) {
    return {
      ready: false,
      checkinsCount: participante.checkinsCount,
      diasAbaixo: 0,
      serie: [],
      inicioLabel: '',
    };
  }
  const isRafael = participante.id === RAFAEL_ID;
  const serie = isRafael
    ? RAFAEL_BASELINE_SERIES
    : steadySeries(Math.min(participante.checkinsCount, 28), participante.checkinsCount);
  return {
    ready: true,
    checkinsCount: participante.checkinsCount,
    diasAbaixo: isRafael ? 6 : 0,
    serie,
    inicioLabel: formatDayMonth(daysAgo(now, serie.length - 1)),
  };
}

function buildCheckins(participante: ParticipanteSeed, now: Date): AthleteCheckinSeries[] {
  if (participante.id === RAFAEL_ID) {
    const valores = [
      [4, 4, 5, 4, 5, 5, 6, 5, 6, 6, 7, 6, 7, 7, 6, 7, 8, 7],
      [3, 4, 4, 5, 5, 4, 5, 6, 6, 7, 6, 7, 7, 8, 7, 8, 8, 8],
      [5, 5, 6, 5, 6, 6, 7, 6, 6, 7, 7, 8, 7, 8, 8, 7, 8, 9],
    ];
    return [
      {
        id: 'ci-pos-lesao',
        nome: 'Pós-lesão · joelho',
        status: 'ativo',
        respondidos: 18,
        total: 28,
        dias: Array.from({ length: 18 }, (_, index) => formatDayMonth(daysAgo(now, 17 - index))),
        itens: [
          { id: 'dor', label: 'Dor no joelho', valores: valores[0] ?? [] },
          { id: 'confianca', label: 'Confiança no movimento', valores: valores[1] ?? [] },
          { id: 'sono', label: 'Sono', valores: valores[2] ?? [] },
        ],
      },
    ];
  }
  if (participante.id === JOAO_ID) {
    return [
      {
        id: 'ci-viagem',
        nome: 'Viagem · sub-17',
        status: 'encerrado',
        respondidos: 7,
        total: 7,
        dias: Array.from({ length: 7 }, (_, index) => formatDayMonth(daysAgo(now, 40 - index))),
        itens: [
          { id: 'sono', label: 'Sono', valores: [6, 5, 6, 7, 6, 7, 7] },
          { id: 'energia', label: 'Energia', valores: [5, 6, 6, 6, 7, 7, 8] },
        ],
      },
    ];
  }
  return [];
}

function at(now: Date, day: number, month: number, hours: number, minutes: number): string {
  const year =
    new Date(now.getFullYear(), month, day) > now ? now.getFullYear() - 1 : now.getFullYear();
  return new Date(year, month, day, hours, minutes).toISOString();
}

function buildInterventions(participante: ParticipanteSeed, now: Date): AthleteIntervention[] {
  if (participante.id !== RAFAEL_ID) return [];
  return [
    {
      id: 'int-seed-3',
      tipo: 'presencial',
      quando: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 40).toISOString(),
      nota: 'Conversa no vestiário, seguro com plano',
      desfecho: 'seguro_com_plano',
      alertaFechado: { id: 'alerta-vermelho-seed', nivel: 'vermelho' },
      passo3: null,
    },
    {
      id: 'int-seed-2',
      tipo: 'telefone',
      quando: at(now, 12, 7, 15, 0),
      nota: '',
      desfecho: 'sem_risco_atual',
      alertaFechado: null,
      passo3: {
        eixos: {
          severidade: 'moderada',
          complexidade: 'baixa',
          incerteza: 'media',
          naoResposta: 'sem_tratamento_previo',
        },
        desfecho: 'tratar_aqui',
      },
    },
    {
      id: 'int-seed-1',
      tipo: 'mensagem',
      quando: at(now, 3, 6, 9, 20),
      nota: '',
      desfecho: 'encaminhado',
      alertaFechado: null,
      passo3: null,
    },
  ];
}

export function buildAthleteSeed(
  participante: ParticipanteSeed,
  alertasAbertos: AlertaSeed[],
  now: Date,
): Omit<AthleteClinicalSnapshot, 'vinculoRevogadoEm' | 'vinculoRevogado'> {
  const isRafael = participante.id === RAFAEL_ID;
  return {
    participante,
    alertasAbertos,
    prescricao: participante.prescricaoAtiva
      ? {
          cadencia: 'diário',
          diasRestantes: 18,
          adesaoPct: Math.min(100, Math.round((participante.checkinsCount / 28) * 100)),
        }
      : null,
    linhaTempo: isRafael ? RAFAEL_TIMELINE : DEFAULT_TIMELINE,
    radar: DEFAULT_RADAR,
    baseline: buildBaseline(participante, now),
    checkins: buildCheckins(participante, now),
    intervencoes: buildInterventions(participante, now),
  };
}
