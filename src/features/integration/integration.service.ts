import {
  INTEGRATION_FLOW_ORDER,
  INTEGRATION_FLOW_STATUSES,
} from './integration.constants';
import { getIngestLog, ingestSinalRisco, ingestSmhatResposta } from './integration.ingest';
import type { AlertaSeed } from '@/features/alerts/alerts.types';
import type { AthleteIntervention } from '@/features/athletes/athletes.types';

import {
  MOCK_ATIVIDADE_EVENTOS,
  MOCK_SINAIS_RISCO,
  MOCK_SMHAT_RESPOSTAS,
  MOCK_USO_DIARIO,
  buildParticipantRevokedView,
  getParticipantAlertHistory,
  getParticipantContactHistory,
  mockParticipantSync,
} from './integration.mocks';
import type {
  AtividadeEventoContract,
  IntegrationFlowStatus,
  IntegrationParticipantSync,
  ParticipantRevokedViewModel,
  UsoDiarioContract,
} from './integration.types';

function withLogTimestamps(status: IntegrationFlowStatus): IntegrationFlowStatus {
  const log = getIngestLog().filter((entry) => entry.flowId === status.flowId);
  const last = log[0];
  if (!last) return status;

  const isOutbound =
    last.eventType === 'smhat.enviada' ||
    last.eventType === 'smhat.lembrete' ||
    last.eventType === 'checkin.prescrito';

  return {
    ...status,
    state: 'mock_local',
    lastInboundAt: isOutbound ? status.lastInboundAt : last.occurredAt,
    lastOutboundAt: isOutbound ? last.occurredAt : status.lastOutboundAt,
  };
}

export async function fetchIntegrationFlowStatuses(): Promise<IntegrationFlowStatus[]> {
  return INTEGRATION_FLOW_ORDER.map((id) => withLogTimestamps(INTEGRATION_FLOW_STATUSES[id]));
}

export async function fetchParticipantIntegrationSync(
  participanteId: string,
): Promise<IntegrationParticipantSync> {
  return mockParticipantSync(participanteId);
}

export async function fetchParticipantRevokedView(
  participanteId: string,
): Promise<{
  view: ParticipantRevokedViewModel;
  alertas: AlertaSeed[];
  intervencoes: AthleteIntervention[];
} | null> {
  const view = buildParticipantRevokedView(participanteId);
  if (!view) return null;
  return {
    view,
    alertas: getParticipantAlertHistory(participanteId),
    intervencoes: getParticipantContactHistory(participanteId),
  };
}

export async function fetchUsoAgregadoMock(grupoSize: number): Promise<{
  uso: UsoDiarioContract[];
  atividades: AtividadeEventoContract[];
  kAnonimatoBloqueado: boolean;
}> {
  return {
    uso: MOCK_USO_DIARIO,
    atividades: MOCK_ATIVIDADE_EVENTOS,
    kAnonimatoBloqueado: grupoSize < 5,
  };
}

/** Demo local: reprocessa mocks como se Realtime tivesse entregue. */
export async function runDemoIngestPass(): Promise<void> {
  for (const row of MOCK_SMHAT_RESPOSTAS) {
    ingestSmhatResposta(row);
  }
  for (const sinal of MOCK_SINAIS_RISCO) {
    ingestSinalRisco(sinal);
  }
}
