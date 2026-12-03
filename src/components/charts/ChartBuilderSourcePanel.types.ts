import type { ParticipanteSeed } from '@/features/alerts/alerts.types';
import type { GraphSpec, GraphSpecPatch } from '@/features/bud/bud.types';
import type { CheckinChartSource } from '@/features/checkins/checkins.types';

export interface ChartBuilderSourcePanelProps {
  spec: GraphSpec;
  sources: CheckinChartSource[];
  roster: ParticipanteSeed[];
  checkinEnabled: boolean;
  canSave: boolean;
  onPatch: (patch: GraphSpecPatch) => void;
  onBackToChat: () => void;
  onDiscard: () => void;
  onSave: () => void;
}

export interface ChartBuilderPresetProps {
  spec: GraphSpec;
  roster: ParticipanteSeed[];
  onPatch: (patch: GraphSpecPatch) => void;
}
