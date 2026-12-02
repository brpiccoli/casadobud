import { env } from '@/config/env';
import type { BudDataMode } from '@/features/bud/bud.types';

/** Modo de dados da casadobud. `seed` só faz sentido em DEV com seeds carregados. */
export const BUD_DATA_MODE: BudDataMode = env.dadosModo;

export function isSeedDataMode(mode: BudDataMode = BUD_DATA_MODE): boolean {
  return mode === 'seed';
}

export function shouldShowTestDataBadge(mode: BudDataMode = BUD_DATA_MODE): boolean {
  return import.meta.env.DEV && (mode === 'seed' || mode === 'placeholder');
}
