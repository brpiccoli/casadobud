import { CLUBE_DEMO_ALERTAS, CLUBE_DEMO_PARTICIPANTES, sortAlertas } from './alerts.mocks';
import type { AlertaSeed, ParticipanteSeed } from './alerts.types';

/** Mock até RPC `obter_alertas` + Realtime em `alerta`. */
export async function fetchAlertasAbertos(
  _instituicaoId = 'clube-demo',
): Promise<AlertaSeed[]> {
  void _instituicaoId;
  return sortAlertas(CLUBE_DEMO_ALERTAS.filter((item) => item.aberto));
}

export async function fetchParticipantesClube(
  _instituicaoId = 'clube-demo',
): Promise<ParticipanteSeed[]> {
  void _instituicaoId;
  return CLUBE_DEMO_PARTICIPANTES;
}

export async function fetchParticipanteById(
  participanteId: string,
): Promise<ParticipanteSeed | null> {
  return CLUBE_DEMO_PARTICIPANTES.find((item) => item.id === participanteId) ?? null;
}
