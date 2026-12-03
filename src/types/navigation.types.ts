import type { GraphType } from '@/features/bud/bud.types';

export interface LoginLocationState {
  from?: string;
}

export interface ChartBuilderLocationState {
  conversationId?: string;
  template?: GraphType;
  /** O rascunho nasceu no construtor (não veio do chat). */
  startedInBuilder?: boolean;
}

export interface ChartsLocationState {
  savedChartId?: string;
}
