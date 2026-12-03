import {
  fecharAlerta,
  fetchAlertasAbertos,
  fetchParticipanteById,
  resetAlertasFechados,
} from '@/features/alerts/alerts.service';
import { fetchParticipantIntegrationSync } from '@/features/integration';

import { buildAthleteSeed } from './athletes.mocks';
import type {
  AthleteClinicalSnapshot,
  AthleteIntervention,
  RegisterInterventionInput,
} from './athletes.types';
import { sortInterventions } from './athletes.utils';

interface AthletesStore {
  intervencoes: Map<string, AthleteIntervention[]>;
}

let store: AthletesStore = { intervencoes: new Map() };

export function resetAthletesStore(): void {
  store = { intervencoes: new Map() };
  resetAlertasFechados();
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
  const seed = buildAthleteSeed(participante, abertos, new Date());

  return {
    ...seed,
    intervencoes: sortInterventions([
      ...seed.intervencoes,
      ...(store.intervencoes.get(participanteId) ?? []),
    ]),
    vinculoRevogadoEm: sync.vinculoRevogado?.revogadoEm ?? null,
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
