import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import {
  createRosterCategory,
  fetchRoster,
  removeFromRoster,
  restoreToRoster,
  revogarVinculo,
  sendSmhatSurvey,
  updateRosterCategory,
} from '@/features/roster/roster.service';
import type {
  RosterAthlete,
  RosterCategoryChange,
  SendSmhatInput,
} from '@/features/roster/roster.types';
import { queryKeys } from '@/lib/queryKeys';

function useRosterInvalidation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.roster(userId) });
  };
}

export function useRosterQuery() {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: queryKeys.roster(userId),
    queryFn: fetchRoster,
    enabled: !!userId,
  });
}

export function useSetRosterCategoryMutation() {
  const invalidate = useRosterInvalidation();

  return useMutation({
    mutationFn: async ({ athleteIds, categoria, nova }: RosterCategoryChange) => {
      const resolved = nova ? await createRosterCategory(categoria) : categoria;
      await updateRosterCategory({ athleteIds, categoria: resolved });
      return resolved;
    },
    onSuccess: invalidate,
  });
}

export function useRemoveFromRosterMutation() {
  const invalidate = useRosterInvalidation();

  return useMutation({
    mutationFn: (athleteIds: string[]) => removeFromRoster(athleteIds),
    onSuccess: invalidate,
  });
}

export function useRevogarVinculoMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const invalidateRoster = useRosterInvalidation();

  return useMutation({
    mutationFn: (participanteId: string) => revogarVinculo(participanteId),
    onSuccess: (athlete) => {
      invalidateRoster();
      void queryClient.invalidateQueries({
        queryKey: queryKeys.athleteClinical(athlete.id),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.checkinRoster });
      void queryClient.invalidateQueries({ queryKey: queryKeys.alertasAbertos });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dashboardChartsAll(userId),
      });
    },
  });
}

export function useRestoreToRosterMutation() {
  const invalidate = useRosterInvalidation();

  return useMutation({
    mutationFn: (athletes: RosterAthlete[]) => restoreToRoster(athletes),
    onSuccess: invalidate,
  });
}

export function useSendSmhatMutation() {
  const invalidate = useRosterInvalidation();

  return useMutation({
    mutationFn: (input: SendSmhatInput) => sendSmhatSurvey(input),
    onSuccess: invalidate,
  });
}
