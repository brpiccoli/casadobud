import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { DASHBOARD_PERIOD_OPTIONS } from '@/features/charts/charts.constants';
import {
  addDashboardChart,
  fetchDashboardCharts,
  persistDashboardCharts,
  persistDashboardGroups,
  persistDashboardPeriod,
  readDashboardCharts,
  readDashboardGroups,
  readDashboardPeriod,
} from '@/features/charts/charts.service';
import type { DashboardChart, DashboardPeriod, DashboardSeedContext } from '@/features/charts/charts.types';
import { applyGroupsToCharts, applyPeriodToCharts } from '@/features/charts/charts.utils';
import { readStoredDashboard } from '@/features/charts/charts.storage';
import { queryKeys } from '@/lib/queryKeys';

function useSeedContext(): DashboardSeedContext {
  const { trilha, papel } = useVocabulary();
  return { trilha, papel };
}

export function syncPeriodCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string,
  charts: DashboardChart[],
) {
  const groups = readStoredDashboard(userId).filtroGrupos ?? [];
  DASHBOARD_PERIOD_OPTIONS.forEach((option) => {
    queryClient.setQueryData(
      queryKeys.dashboardCharts(userId, option.value, groups),
      applyGroupsToCharts(applyPeriodToCharts(charts, option.value), groups),
    );
  });
  void queryClient.invalidateQueries({
    queryKey: queryKeys.dashboardChartsAll(userId),
    refetchType: 'none',
  });
}

export function useDashboardChartsQuery(period: DashboardPeriod, groups: string[] = []) {
  const { user } = useAuth();
  const userId = user?.id;
  const seed = useSeedContext();

  return useQuery({
    queryKey: queryKeys.dashboardCharts(userId ?? '', period, groups),
    queryFn: () => fetchDashboardCharts(userId!, period, seed, groups),
    enabled: !!userId,
    placeholderData: (previous) => previous,
  });
}

export function useDashboardPeriodState() {
  const { user } = useAuth();
  const userId = user?.id;
  const seed = useSeedContext();

  return useQuery({
    queryKey: [...queryKeys.dashboardChartsAll(userId ?? ''), 'period'],
    queryFn: () => readDashboardPeriod(userId!, seed),
    enabled: !!userId,
  });
}

export function useAddDashboardChart() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;
  const seed = useSeedContext();

  return useCallback(
    async (chart: DashboardChart) => {
      if (!userId) return;
      const next = await addDashboardChart(userId, chart, seed);
      syncPeriodCaches(queryClient, userId, next);
    },
    [queryClient, userId, seed],
  );
}

export function useUpdateDashboardCharts() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;
  const seed = useSeedContext();

  return useCallback(
    (updater: (current: DashboardChart[]) => DashboardChart[]) => {
      if (!userId) return;
      const next = persistDashboardCharts(userId, updater(readDashboardCharts(userId, seed)));
      syncPeriodCaches(queryClient, userId, next);
    },
    [queryClient, userId, seed],
  );
}

export function usePersistDashboardPeriod() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;

  return useCallback(
    (period: DashboardPeriod, customRangeDays?: number) => {
      if (!userId) return;
      persistDashboardPeriod(userId, period, customRangeDays);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dashboardChartsAll(userId),
      });
    },
    [queryClient, userId],
  );
}

export function useDashboardGroupsState() {
  const { user } = useAuth();
  const userId = user?.id;
  const seed = useSeedContext();

  return useQuery({
    queryKey: queryKeys.dashboardGroups(userId ?? ''),
    queryFn: () => readDashboardGroups(userId!, seed),
    enabled: !!userId,
  });
}

export function usePersistDashboardGroups() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;

  return useCallback(
    (groups: string[]) => {
      if (!userId) return;
      persistDashboardGroups(userId, groups);
      queryClient.setQueryData(queryKeys.dashboardGroups(userId), groups);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dashboardChartsAll(userId),
        refetchType: 'none',
      });
    },
    [queryClient, userId],
  );
}
