import type { IntegrationFlowStatus, IntegrationParticipantSync } from '@/features/integration';

export interface IntegrationSyncPanelProps {
  flows?: IntegrationFlowStatus[];
  sync?: IntegrationParticipantSync | null;
  compact?: boolean;
  title?: string;
}
