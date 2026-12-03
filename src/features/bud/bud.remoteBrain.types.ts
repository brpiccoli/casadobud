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
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}
