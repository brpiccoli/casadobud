import { normalizeChartLayouts } from './charts.layout';
import { applyGroupsToCharts, applyPeriodToCharts, insertChart } from './charts.utils';
import { buildDefaultDashboard } from './charts.mocks';
import { readStoredDashboard, writeStoredDashboard } from './charts.storage';
import type {
  DashboardChart,
  DashboardPeriod,
  DashboardSeedContext,
  StoredDashboard,
} from './charts.types';
import { DEFAULT_CUSTOM_RANGE_DAYS, DEFAULT_DASHBOARD_PERIOD } from './charts.constants';

// Mock + localStorage até RPCs `fn_dados_card` / `fn_criar_dashboard_padrao` + RLS.
function canonicalStore(
  userId: string,
  seed: DashboardSeedContext,
  storage: Storage = window.localStorage,
): StoredDashboard {
  const stored = readStoredDashboard(userId, storage);
  if (stored.initialized) {
    const items = normalizeChartLayouts(stored.items);
    if (items === stored.items) return stored;
    const next = { ...stored, items };
    writeStoredDashboard(userId, next, storage);
    return next;
  }
  const items = normalizeChartLayouts(buildDefaultDashboard(seed));
  const next: StoredDashboard = {
    version: 2,
    initialized: true,
    items,
    periodoGlobal: DEFAULT_DASHBOARD_PERIOD,
    customRangeDays: DEFAULT_CUSTOM_RANGE_DAYS,
  };
  writeStoredDashboard(userId, next, storage);
  return next;
}

export function readDashboardCharts(
  userId: string,
  seed: DashboardSeedContext = { trilha: 'clube', papel: 'psicologo' },
  storage: Storage = window.localStorage,
): DashboardChart[] {
  return canonicalStore(userId, seed, storage).items;
}

export function readDashboardPeriod(
  userId: string,
  seed: DashboardSeedContext = { trilha: 'clube', papel: 'psicologo' },
  storage: Storage = window.localStorage,
): { period: DashboardPeriod; customRangeDays: number } {
  const store = canonicalStore(userId, seed, storage);
  return {
    period: store.periodoGlobal ?? DEFAULT_DASHBOARD_PERIOD,
    customRangeDays: store.customRangeDays ?? DEFAULT_CUSTOM_RANGE_DAYS,
  };
}

export function persistDashboardCharts(
  userId: string,
  charts: DashboardChart[],
  storage: Storage = window.localStorage,
): DashboardChart[] {
  const current = readStoredDashboard(userId, storage);
  writeStoredDashboard(
    userId,
    {
      version: 2,
      initialized: true,
      items: charts,
      periodoGlobal: current.periodoGlobal ?? DEFAULT_DASHBOARD_PERIOD,
      customRangeDays: current.customRangeDays ?? DEFAULT_CUSTOM_RANGE_DAYS,
      ...(current.filtroGrupos ? { filtroGrupos: current.filtroGrupos } : {}),
    },
    storage,
  );
  return charts;
}

export function readDashboardGroups(
  userId: string,
  seed: DashboardSeedContext = { trilha: 'clube', papel: 'psicologo' },
  storage: Storage = window.localStorage,
): string[] {
  return canonicalStore(userId, seed, storage).filtroGrupos ?? [];
}

export function persistDashboardGroups(
  userId: string,
  groups: string[],
  storage: Storage = window.localStorage,
): void {
  const current = readStoredDashboard(userId, storage);
  writeStoredDashboard(userId, { ...current, version: 2, filtroGrupos: groups }, storage);
}

export function persistDashboardPeriod(
  userId: string,
  period: DashboardPeriod,
  customRangeDays = DEFAULT_CUSTOM_RANGE_DAYS,
  storage: Storage = window.localStorage,
): void {
  const current = readStoredDashboard(userId, storage);
  writeStoredDashboard(
    userId,
    {
      ...current,
      version: 2,
      initialized: current.initialized,
      periodoGlobal: period,
      customRangeDays: Math.min(400, Math.max(1, customRangeDays)),
    },
    storage,
  );
}

export async function fetchDashboardCharts(
  userId: string,
  period: DashboardPeriod,
  seed: DashboardSeedContext = { trilha: 'clube', papel: 'psicologo' },
  groups: string[] = [],
): Promise<DashboardChart[]> {
  return applyGroupsToCharts(applyPeriodToCharts(readDashboardCharts(userId, seed), period), groups);
}

export async function saveDashboardCharts(
  userId: string,
  charts: DashboardChart[],
): Promise<DashboardChart[]> {
  return persistDashboardCharts(userId, charts);
}

export async function addDashboardChart(
  userId: string,
  chart: DashboardChart,
  seed: DashboardSeedContext = { trilha: 'clube', papel: 'psicologo' },
): Promise<DashboardChart[]> {
  return persistDashboardCharts(userId, insertChart(readDashboardCharts(userId, seed), chart));
}
