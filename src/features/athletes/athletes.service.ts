import {
  fecharAlerta,
  fetchAlertasAbertos,
  fetchParticipanteById,
  resetAlertasFechados,
} from '@/features/alerts/alerts.service';
import { CADENCIA_SHORT_LABELS } from '@/features/checkins/checkins.constants';
import {
  listAthleteCheckins,
  resetCheckinsStore,
  type AthleteCheckinPrescricao,
} from '@/features/checkins/checkins.service';
import { daysRemaining, isStandardModelo, scheduledDays } from '@/features/checkins/checkins.utils';
import { fetchParticipantIntegrationSync } from '@/features/integration';

import { buildAthleteSeed } from './athletes.mocks';
import type {
  AthleteCheckinSeries,
  AthleteClinicalSnapshot,
  AthleteIntervention,
  AthletePrescricao,
  RegisterInterventionInput,
} from './athletes.types';
import { formatDayMonth, sortInterventions } from './athletes.utils';

interface AthletesStore {
  intervencoes: Map<string, AthleteIntervention[]>;
}

let store: AthletesStore = { intervencoes: new Map() };

export function resetAthletesStore(): void {
  store = { intervencoes: new Map() };
  resetAlertasFechados();
  resetCheckinsStore();
}

function toDate(dateKey: string): Date {
  const [year = 0, month = 1, day = 1] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function buildPrescribedSeries({
  prescricao,
  modelo,
  respostas,
}: AthleteCheckinPrescricao): AthleteCheckinSeries {
  const dates = [...new Set(respostas.map((item) => item.data))].sort();
  return {
    id: prescricao.id,
    nome: modelo.nome,
    status: prescricao.estado === 'ativa' ? 'ativo' : 'encerrado',
    respondidos: dates.length,
    total: scheduledDays(prescricao),
    dias: dates.map((date) => formatDayMonth(toDate(date))),
    itens: modelo.itens.map((item) => ({
      id: item.id,
      label: item.label,
      valores: dates.map(
        (date) =>
          respostas.find((resposta) => resposta.data === date && resposta.itemId === item.id)
            ?.valor ?? 0,
      ),
    })),
  };
}

function buildPrescribedPrescricao(
  { prescricao, respostas }: AthleteCheckinPrescricao,
  now: Date,
): AthletePrescricao {
  const answered = new Set(respostas.map((item) => item.data)).size;
  const due = scheduledDays(prescricao, now);
  return {
    cadencia: CADENCIA_SHORT_LABELS[prescricao.cadencia],
    diasRestantes: daysRemaining(prescricao.fim, now),
    adesaoPct: due === 0 ? 0 : Math.min(100, Math.round((answered / due) * 100)),
  };
}

/**
 * Mock em memória até as RPCs `obter_participante`, `obter_escores_janela`,
 * `obter_baseline` e `registrar_intervencao`. A nota da intervenção fica só aqui:
 * nunca é lida pelo chat, pelo modelo nem por integrações.
 */
export async function fetchAthleteClinical(
  participanteId: string,
): Promise<AthleteClinicalSnapshot | null> {
  const participante = await fetchParticipanteById(participanteId);
  if (!participante) return null;

  const [alertas, sync] = await Promise.all([
    fetchAlertasAbertos(),
    fetchParticipantIntegrationSync(participanteId),
  ]);
  const abertos = alertas.filter((alerta) => alerta.participanteId === participanteId);
  const now = new Date();
  const seed = buildAthleteSeed(participante, abertos, now);
  const prescribed = listAthleteCheckins(participanteId);
  const active = prescribed.find((item) => item.prescricao.estado === 'ativa');

  return {
    ...seed,
    prescricao: active ? buildPrescribedPrescricao(active, now) : seed.prescricao,
    checkins: [
      ...prescribed.filter((item) => !isStandardModelo(item.modelo)).map(buildPrescribedSeries),
      ...seed.checkins,
    ],
    intervencoes: sortInterventions([
      ...seed.intervencoes,
      ...(store.intervencoes.get(participanteId) ?? []),
    ]),
    vinculoRevogadoEm: sync.vinculoRevogado?.revogadoEm ?? null,
    vinculoRevogado: sync.vinculoRevogado,
  };
}

export async function registerIntervention(
  input: RegisterInterventionInput,
): Promise<AthleteIntervention> {
  const alertas = input.fecharAlertaId ? await fetchAlertasAbertos() : [];
  const alerta = alertas.find(
    (item) => item.id === input.fecharAlertaId && item.participanteId === input.participanteId,
  );

  const intervention: AthleteIntervention = {
    id: `int-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    tipo: input.tipo,
    quando: input.quando,
    nota: input.nota.trim(),
    desfecho: input.desfecho,
    alertaFechado: alerta ? { id: alerta.id, nivel: alerta.nivel } : null,
    passo3: input.passo3,
  };

  if (alerta) fecharAlerta(alerta.id);
  const current = store.intervencoes.get(input.participanteId) ?? [];
  store.intervencoes.set(input.participanteId, [intervention, ...current]);
  return intervention;
}
