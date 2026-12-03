import type { GraphSpec, GraphSpecPatch } from '@/features/bud/bud.types';

export interface ChartBuilderAxisFieldsProps {
  spec: GraphSpec;
  onPatch: (patch: GraphSpecPatch) => void;
  className?: string;
}

export interface AxisFieldProps {
  id: string;
  label: string;
  value: string;
  onCommit: (value: string) => void;
}
