import type { CheckinChartSource } from '@/features/checkins/checkins.types';

import type { BudStore } from './bud.store';
import type { Athlete } from './bud.types';

export interface SseFrame {
  event: string;
  data: string;
}

export interface RemoteBudBrainOptions {
  endpoint: string;
  getAccessToken: () => Promise<string | null>;
  roster: Athlete[];
  store: BudStore;
  /** Check-ins que podem virar fonte de gráfico (vão no contexto da tela, como no chat principal). */
  getCheckinSources?: () => Promise<CheckinChartSource[]>;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}
