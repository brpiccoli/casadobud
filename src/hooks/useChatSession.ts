import { useMemo, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { buildSessionContext } from '@/features/bud/bud.context';
import type { BudState } from '@/features/bud/bud.engine.types';
import type { BudStore } from '@/features/bud/bud.store';
import type { BudScreen, SessionContext } from '@/features/bud/bud.types';
import { toDashboardChart } from '@/features/bud/graphSpec.utils';
import { NEW_CHART_FOOTER } from '@/features/charts/charts.constants';
import { withChartDensity } from '@/features/charts/densidade';
import { addDashboardChart } from '@/features/charts/charts.service';
import { createRemoteBudBrain } from '@/features/bud/bud.remoteBrain';
import { fetchCheckinChartSources } from '@/features/checkins/checkins.service';
import { getChatSession, type ChatSession } from '@/features/chat/chat.session';
import { CHAT_ATTACHMENTS_BUCKET, CHAT_ENDPOINT_PATH } from '@/features/chat/chat.constants';
import { env } from '@/config/env';
import { supabase } from '@/integrations/supabase/client';
import { useCurrentStaff } from '@/hooks/useCurrentStaff';
import { syncPeriodCaches } from '@/hooks/useDashboardChartsQuery';

export function useChatSession(): ChatSession {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? 'anonimo';

  return useMemo(
    () =>
      getChatSession(userId, {
        createBrain:
          env.budChatEngine === 'llm'
            ? ({ store, roster }) =>
                createRemoteBudBrain({
                  endpoint: `${env.supabaseUrl}${CHAT_ENDPOINT_PATH}`,
                  apiKey: env.supabasePublishableKey,
                  getAccessToken: async () => {
                    const { data } = await supabase.auth.getSession();
                    return data.session?.access_token ?? null;
                  },
                  store,
                  roster,
                  getCheckinSources: fetchCheckinChartSources,
                })
            : undefined,
        uploadAttachment:
          env.budChatEngine === 'llm'
            ? async (file, storagePath) => {
                const { error } = await supabase.storage
                  .from(CHAT_ATTACHMENTS_BUCKET)
                  .upload(storagePath, file, { contentType: file.type, upsert: false });
                if (error) throw error;
              }
            : undefined,
        saveToDashboard: async (spec) => {
          const id = crypto.randomUUID();
          const chart = withChartDensity(
            toDashboardChart(spec, { id, footer: NEW_CHART_FOOTER, isNew: true }),
          );
          const next = await addDashboardChart(userId, chart);
          syncPeriodCaches(queryClient, userId, next);
          return id;
        },
      }),
    [queryClient, userId],
  );
}

export function useBudState(store: BudStore): BudState {
  return useSyncExternalStore(store.subscribe, store.getState);
}

export function useBudSessionContext(screen: BudScreen): SessionContext {
  const { displayName } = useCurrentStaff();
  const { tipo } = useVocabulary();
  return useMemo(
    () => buildSessionContext({ userName: displayName, institutionTipo: tipo, screen }),
    [displayName, screen, tipo],
  );
}
