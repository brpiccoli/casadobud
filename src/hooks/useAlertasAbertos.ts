import { useQuery } from '@tanstack/react-query';

import { fetchAlertasAbertos } from '@/features/alerts/alerts.service';
import { queryKeys } from '@/lib/queryKeys';

export function useAlertasAbertosQuery() {
  return useQuery({
    queryKey: queryKeys.alertasAbertos,
    queryFn: () => fetchAlertasAbertos(),
    staleTime: 0,
  });
}
