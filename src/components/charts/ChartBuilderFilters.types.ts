import type { Athlete, GraphSpec, GraphSpecPatch } from '@/features/bud/bud.types';

export interface ChartBuilderFiltersProps {
  spec: GraphSpec;
  roster: Athlete[];
  onPatch: (patch: GraphSpecPatch) => void;
  /** Gestão não vê filtro de participantes (Spec). */
  showParticipants?: boolean;
  grupoLabel?: string;
  participantesLabel?: string;
  conjuntoLabel?: string;
  /** Abre o painel de fonte (ex.: check-in prescrito). */
  onOpenSource?: () => void;
}
