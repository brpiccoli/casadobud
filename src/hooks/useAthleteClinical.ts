import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchAthleteClinical, registerIntervention } from '@/features/athletes/athletes.service';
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
