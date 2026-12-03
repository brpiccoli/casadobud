import { CLUBE_DEMO_ALERTAS, CLUBE_DEMO_PARTICIPANTES, sortAlertas } from './alerts.mocks';
import type { AlertaSeed, ParticipanteSeed } from './alerts.types';

const alertasFechados = new Set<string>();
let alertasCriados: AlertaSeed[] = [];

export function resetAlertasFechados(): void {
  alertasFechados.clear();
  alertasCriados = [];
}

/** Mock do alerta que o servidor cria ao receber `checkin.respondido` com `gera_azul`. Um aberto por atleta. */
export function registrarAlertaCriado(alerta: AlertaSeed): AlertaSeed {
  const existente = alertasCriados.find(
    (item) =>
      item.aberto &&
      item.participanteId === alerta.participanteId &&
      item.nivel === alerta.nivel &&
      !alertasFechados.has(item.id),
  );
  if (existente) return existente;
  alertasCriados = [...alertasCriados, alerta];
  return alerta;
}

/** Mock até RPC de registrar intervenção fechar o alerta no banco. */
export function fecharAlerta(alertaId: string): void {
  alertasFechados.add(alertaId);
}

/** Mock até RPC `obter_alertas` + Realtime em `alerta`. */
export async function fetchAlertasAbertos(_instituicaoId = 'clube-demo'): Promise<AlertaSeed[]> {
  void _instituicaoId;
  return sortAlertas(
    [...CLUBE_DEMO_ALERTAS, ...alertasCriados].filter(
      (item) => item.aberto && !alertasFechados.has(item.id),
    ),
  );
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
