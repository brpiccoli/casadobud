import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchAthleteClinical,
  generateAthleteResumo,
  listAthleteResumos,
  registerIntervention,
} from '@/features/athletes/athletes.service';
import type { RegisterInterventionInput } from '@/features/athletes/athletes.types';
import { queryKeys } from '@/lib/queryKeys';

export function useAthleteClinicalQuery(participanteId: string) {
  return useQuery({
    queryKey: queryKeys.athleteClinical(participanteId),
    queryFn: () => fetchAthleteClinical(participanteId),
    enabled: !!participanteId,
    staleTime: 0,
  });
}

export function useAthleteResumosQuery(participanteId: string) {
  return useQuery({
    queryKey: queryKeys.athleteResumos(participanteId),
    queryFn: () => listAthleteResumos(participanteId),
    enabled: !!participanteId,
    staleTime: 0,
  });
}

export function useRegisterInterventionMutation(participanteId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: RegisterInterventionInput) => registerIntervention(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.athleteClinical(participanteId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasAbertos }),
      ]),
  });
}

export function useGenerateAthleteResumoMutation(participanteId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (authorName?: string) => generateAthleteResumo(participanteId, authorName),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.athleteResumos(participanteId) }),
  });
}
