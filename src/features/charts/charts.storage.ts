import type { ChartLayout, DashboardChart, DashboardPeriod, StoredDashboard } from './charts.types';
import { DEFAULT_CUSTOM_RANGE_DAYS, DEFAULT_DASHBOARD_PERIOD } from './charts.constants';

const DASHBOARD_STORAGE_PREFIX = 'casadobud:dashboard:';
/** v2 · presets clínicos Clube/Instituição (alert_queue, compliance, …). */
const DASHBOARD_STORAGE_VERSION = 2;

function storageKey(userId: string): string {
  return `${DASHBOARD_STORAGE_PREFIX}${userId}`;
}

function emptyStoredDashboard(): StoredDashboard {
  return {
    version: DASHBOARD_STORAGE_VERSION,
    initialized: false,
    items: [],
    periodoGlobal: DEFAULT_DASHBOARD_PERIOD,
    customRangeDays: DEFAULT_CUSTOM_RANGE_DAYS,
  };
}

function isChartLayout(value: unknown): value is ChartLayout {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<ChartLayout>;
  return (
    typeof candidate.x === 'number' &&
    typeof candidate.y === 'number' &&
    typeof candidate.w === 'number' &&
    typeof candidate.h === 'number'
  );
}

function isDashboardChart(value: unknown): value is DashboardChart {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<DashboardChart>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.kind === 'string' &&
    isChartLayout(candidate.layout)
  );
}

function isPeriod(value: unknown): value is DashboardPeriod {
  return (
    value === 'last7Days' ||
    value === 'last30Days' ||
    value === 'last90Days' ||
    value === 'season' ||
    value === 'custom'
  );
}

function readGroups(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

function isStoredDashboard(value: unknown): value is StoredDashboard {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<StoredDashboard>;
  return (
    candidate.version === DASHBOARD_STORAGE_VERSION &&
    typeof candidate.initialized === 'boolean' &&
    Array.isArray(candidate.items) &&
    candidate.items.every(isDashboardChart)
  );
}

export function readStoredDashboard(
  userId: string,
  storage: Storage = window.localStorage,
): StoredDashboard {
  try {
    const raw = storage.getItem(storageKey(userId));
    if (!raw) return emptyStoredDashboard();
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredDashboard(parsed)) return emptyStoredDashboard();
    return {
      ...parsed,
      periodoGlobal: isPeriod(parsed.periodoGlobal)
        ? parsed.periodoGlobal
        : DEFAULT_DASHBOARD_PERIOD,
      customRangeDays:
        typeof parsed.customRangeDays === 'number'
          ? parsed.customRangeDays
          : DEFAULT_CUSTOM_RANGE_DAYS,
      ...(readGroups(parsed.filtroGrupos) ? { filtroGrupos: readGroups(parsed.filtroGrupos) } : {}),
    };
  } catch {
    return emptyStoredDashboard();
  }
}

export function writeStoredDashboard(
  userId: string,
  data: StoredDashboard,
  storage: Storage = window.localStorage,
): void {
  try {
    storage.setItem(storageKey(userId), JSON.stringify(data));
  } catch {
    return;
  }
}
