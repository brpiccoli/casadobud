import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchCheckinChartSources,
  fetchCheckinModelos,
  fetchCheckinRoster,
  fetchCheckinSerie,
  prescribeCheckin,
} from '@/features/checkins/checkins.service';
import type { CheckinSerieQuery, PrescribeCheckinInput } from '@/features/checkins/checkins.types';
import { queryKeys } from '@/lib/queryKeys';

export function useCheckinRosterQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.checkinRoster,
    queryFn: fetchCheckinRoster,
    enabled,
    staleTime: 0,
  });
}

export function useCheckinModelosQuery() {
  return useQuery({ queryKey: queryKeys.checkinModelos, queryFn: fetchCheckinModelos });
}

/** Fonte "Check-in prescrito" do Novo gráfico. */
export function useCheckinChartSourcesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.checkinSources,
    queryFn: fetchCheckinChartSources,
    enabled,
  });
}

export function useCheckinSerieQuery(query: CheckinSerieQuery | null) {
  return useQuery({
    queryKey: queryKeys.checkinSerie(
      query?.modeloId ?? '',
      query?.medida ?? '',
      query?.participanteIds ?? [],
    ),
    queryFn: () => (query ? fetchCheckinSerie(query) : Promise.reject(new Error('sem consulta'))),
    enabled: query !== null && query.participanteIds.length > 0,
  });
}

export function usePrescribeCheckinMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: PrescribeCheckinInput) => prescribeCheckin(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.checkinRoster }),
        queryClient.invalidateQueries({ queryKey: queryKeys.checkinModelos }),
        queryClient.invalidateQueries({ queryKey: queryKeys.checkinSources }),
        queryClient.invalidateQueries({ queryKey: ['athleteClinical'] }),
      ]),
  });
}
