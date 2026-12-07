import { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { ChartBuilderAxisFields } from '@/components/charts/ChartBuilderAxisFields';
import { ChartBuilderFilters } from '@/components/charts/ChartBuilderFilters';
import { ChartBuilderRail } from '@/components/charts/ChartBuilderRail';
import {
  ChartBuilderPreset,
  ChartBuilderSourcePanel,
} from '@/components/charts/ChartBuilderSourcePanel';
import { ChartCard } from '@/components/charts/ChartCard';
import type { ChartCardAction } from '@/components/charts/ChartCard.types';
import { RenameChartDialog } from '@/components/charts/RenameChartDialog';
import { Button } from '@/components/ui/button';
import { COMING_SOON_MESSAGE } from '@/constants/feedback';
import { ROUTES, chartBuilderPath, conversationPath } from '@/constants/routes';
import type { BudChatMessage, GraphDraftSource } from '@/features/bud/bud.engine.types';
import { EMPTY_THREAD, getActiveSpec } from '@/features/bud/bud.store';
import type { GraphSpecPatch, GraphType } from '@/features/bud/bud.types';
import { toDashboardChart } from '@/features/bud/graphSpec.utils';
import {
  builderRailTitle,
  draftCanvasTitle,
  threadKeyForGraph,
} from '@/features/charts/charts.builder';
import { checkinChartFooter, isCheckinSpec } from '@/features/charts/charts.checkinSource';
import { NEW_CHART_FOOTER } from '@/features/charts/charts.constants';
import {
  BUILDER_CHART_FOOTER,
  BUD_CREATE_WELCOME,
  TEMPLATE_WELCOME,
  buildTemplateSpec,
} from '@/features/charts/charts.templates';
import type { ChartLocalPeriod } from '@/features/charts/charts.types';
import { withChartDensity } from '@/features/charts/densidade';
import { CHAT_STREAM_DELAY_MS } from '@/features/chat/chat.constants';
import { runChatTurn } from '@/features/chat/chat.turn';
import { buildStaffConversationFromThread, isThreadStreaming } from '@/features/chat/chat.utils';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { useBudSessionContext, useBudState, useChatSession } from '@/hooks/useChatSession';
import { useCheckinChartSourcesQuery, useCheckinRosterQuery } from '@/hooks/useCheckins';
import { useAddDashboardChart } from '@/hooks/useDashboardChartsQuery';
import { useDictation } from '@/hooks/useDictation';
import { useSaveStaffConversationMutation } from '@/hooks/useStaffConversationMutations';
import { useStaffConversationsQuery } from '@/hooks/useStaffConversationsQuery';
import { appendTranscript } from '@/features/chat/chat.utils';
import { DICTATION_MESSAGES } from '@/features/chat/chat.constants';
import type { ChartBuilderLocationState } from '@/types/navigation.types';

import { chartBuilderStyles as styles } from './ChartBuilder.styles';

function seedBudMessage(
  append: (threadKey: string, message: BudChatMessage) => void,
  threadKey: string,
  id: string,
  text: string,
  graphId?: string,
) {
  append(threadKey, {
    id,
    role: 'bud',
    text,
    status: 'done',
    graphIds: graphId ? [graphId] : [],
    redirectGraphId: null,
    confirmationGraphId: null,
  });
}

type LeftView = 'auto' | 'chat' | 'source';

function builderNavState(
  navState: ChartBuilderLocationState | null,
  threadKey: string,
): ChartBuilderLocationState {
  return {
    ...navState,
    conversationId: threadKey,
    startedInBuilder: navState?.conversationId ? navState.startedInBuilder : true,
  };
}

export function ChartBuilder() {
  const { graphId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const chat = useChatSession();
  const budState = useBudState(chat.store);
  const addDashboardChart = useAddDashboardChart();
  const { data: conversations = [] } = useStaffConversationsQuery();
  const saveConversation = useSaveStaffConversationMutation();
  const builderContext = useBudSessionContext('builder');
  const { t, papel, tipo } = useVocabulary();
  const dictation = useDictation();
  const navState = location.state as ChartBuilderLocationState | null;
  const template = navState?.template;
  const fromChat = Boolean(navState?.conversationId) && !navState?.startedInBuilder;
  const draftSource: GraphDraftSource = template ? 'dashboard' : 'chat';
  const [ownKey] = useState(() => crypto.randomUUID());
  const [composer, setComposer] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [leftView, setLeftView] = useState<LeftView>('auto');
  const [creating, setCreating] = useState(() => Boolean(template && !graphId));
  const [periodoLocal, setPeriodoLocal] = useState<ChartLocalPeriod>('tudo');
  const bootstrapped = useRef(false);
  const showParticipants = papel === 'psicologo';
  const checkinEnabled = tipo === 'clube' && showParticipants;
  const { data: checkinSources = [] } = useCheckinChartSourcesQuery(checkinEnabled);
  const { data: checkinRoster = [] } = useCheckinRosterQuery(checkinEnabled);

  const threadKey =
    navState?.conversationId ??
    (graphId ? threadKeyForGraph(budState.threads, graphId) : null) ??
    ownKey;
  const conversationId = fromChat ? threadKey : undefined;
  const draft = graphId ? (budState.drafts[graphId] ?? null) : null;
  const spec = graphId ? getActiveSpec(draft ?? undefined) : null;
  const thread = budState.threads[threadKey] ?? EMPTY_THREAD;
  const streaming = isThreadStreaming(thread.messages);
  const executor = chat.executorFor(threadKey, draftSource);
  const checkinMode = Boolean(spec && isCheckinSpec(spec));
  const showSourcePanel =
    checkinEnabled &&
    Boolean(spec) &&
    (leftView === 'source' || (leftView === 'auto' && checkinMode));

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;

    const createFromTemplate = async (graphType: GraphType) => {
      const outcome = await executor.createGraph(buildTemplateSpec(graphType), builderContext);
      if (!outcome.ok || outcome.nome !== 'criar_grafico') {
        setCreating(false);
        toast.error(outcome.ok ? 'Não consegui montar o gráfico.' : outcome.mensagem);
        navigate(ROUTES.charts, { replace: true });
        return;
      }

      const id = outcome.dados.id;
      chat.store.updateThread(threadKey, { focusGraphId: id });
      seedBudMessage(
        chat.store.appendMessage,
        threadKey,
        chat.createId(),
        TEMPLATE_WELCOME(graphType),
        id,
      );
      navigate(chartBuilderPath(id), {
        replace: true,
        state: builderNavState(navState, threadKey),
      });
    };

    if (!graphId) {
      if (template) {
        void createFromTemplate(template);
        return;
      }
      if (chat.store.getThread(threadKey).messages.length === 0) {
        seedBudMessage(chat.store.appendMessage, threadKey, chat.createId(), BUD_CREATE_WELCOME);
      }
      return;
    }

    chat.store.updateThread(threadKey, { focusGraphId: graphId });
    if (chat.store.getThread(threadKey).messages.length > 0) return;

    if (spec) {
      seedBudMessage(
        chat.store.appendMessage,
        threadKey,
        chat.createId(),
        TEMPLATE_WELCOME(spec.tipo),
        graphId,
      );
    }
  }, [builderContext, chat, executor, graphId, navState, spec, template, threadKey, navigate]);

  const adoptCreatedGraph = (id: string) => {
    if (graphId) return;
    chat.store.updateThread(threadKey, { focusGraphId: id });
    navigate(chartBuilderPath(id), { replace: true, state: builderNavState(navState, threadKey) });
  };

  const persistConversation = () => {
    const previous = conversations.find((conversation) => conversation.id === threadKey);
    saveConversation.mutate(
      buildStaffConversationFromThread(threadKey, chat.store.getThread(threadKey), previous),
    );
  };

  const handlePatch = async (patch: GraphSpecPatch) => {
    if (!graphId) return;
    const outcome = await executor.execute(
      { id: chat.createId(), nome: 'ajustar_grafico', argumentos: { id: graphId, patch } },
      { ...builderContext, grafico_em_foco: spec, tela_atual: 'builder' },
    );
    if (!outcome.ok) toast.error(outcome.mensagem);
  };

  const handleSubmit = (text: string) => {
    setComposer('');
    void runChatTurn({
      session: chat,
      threadKey,
      text,
      baseContext: { ...builderContext, tela_atual: 'builder' },
      streamDelayMs: CHAT_STREAM_DELAY_MS,
    }).then((result) => {
      persistConversation();
      const created = result?.graphIds.at(-1);
      if (created) adoptCreatedGraph(created);
    });
  };

  const handleDictate = async () => {
    if (dictation.isActive) {
      const transcript = await dictation.stop();
      if (!transcript) {
        toast.info(DICTATION_MESSAGES.empty);
        return;
      }
      setComposer((current) => appendTranscript(current, transcript));
      return;
    }
    const result = await dictation.start();
    if (result === 'unsupported') toast.error(DICTATION_MESSAGES.unsupported);
    if (result === 'denied') toast.error(DICTATION_MESSAGES.denied);
    if (result === 'started') toast.message('Gravando… toque no microfone de novo para enviar.');
  };

  const handleSave = async () => {
    if (!graphId || !spec) return;
    const dashboardId = crypto.randomUUID();
    await addDashboardChart(
      withChartDensity(
        toDashboardChart(spec, { id: dashboardId, footer: NEW_CHART_FOOTER, isNew: true }),
        periodoLocal,
      ),
    );
    chat.store.setDraftStatus(graphId, 'saved', dashboardId);
    navigate(ROUTES.charts, { state: { savedChartId: dashboardId } });
  };

  const handleDiscard = () => {
    if (graphId) chat.store.setDraftStatus(graphId, 'discarded');
    navigate(conversationId ? conversationPath(conversationId) : ROUTES.charts);
  };

  const handleAction = (action: ChartCardAction) => {
    if (action === 'delete') {
      handleDiscard();
      return;
    }
    if (action === 'rename') {
      setRenaming(true);
      return;
    }
    toast.info(COMING_SOON_MESSAGE);
  };

  if (graphId && (!spec || draft?.status === 'discarded')) {
    return <Navigate to={ROUTES.charts} replace />;
  }

  const chart =
    spec && graphId
      ? {
          ...toDashboardChart(spec, {
            id: graphId,
            footer: checkinChartFooter(spec) ?? BUILDER_CHART_FOOTER,
          }),
          periodoLocal,
        }
      : null;

  return (
    <div className={styles.root}>
      {showSourcePanel && spec ? (
        <ChartBuilderSourcePanel
          spec={spec}
          sources={checkinSources}
          roster={checkinRoster}
          checkinEnabled={checkinEnabled}
          canSave={Boolean(spec)}
          onPatch={(patch) => void handlePatch(patch)}
          onBackToChat={() => setLeftView('chat')}
          onDiscard={handleDiscard}
          onSave={() => void handleSave()}
        />
      ) : (
        <ChartBuilderRail
          title={builderRailTitle(spec, fromChat)}
          fromChat={fromChat}
          messages={thread.messages}
          draft={draft}
          streaming={streaming || dictation.isActive}
          composerValue={composer}
          onComposerChange={setComposer}
          onSubmit={handleSubmit}
          onDictate={() => void handleDictate()}
          onSelectVersion={(index) => {
            if (graphId) chat.store.setActiveVersion(graphId, index);
          }}
        />
      )}

      <section className={styles.canvas}>
        <header className={styles.canvasHeader}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>
              {spec ? draftCanvasTitle(spec.titulo) : 'Novo gráfico'}
            </h1>
            {spec ? (
              <Button
                variant="quiet"
                size="icon-xs"
                className={styles.rename}
                aria-label="Renomear gráfico"
                onClick={() => setRenaming(true)}
              >
                <Pencil />
              </Button>
            ) : null}
          </div>
          {showSourcePanel ? null : (
            <div className={styles.actions}>
              <Button variant="ghost" onClick={handleDiscard}>
                Descartar
              </Button>
              <Button onClick={() => void handleSave()} disabled={!spec}>
                Salvar no dashboard
              </Button>
            </div>
          )}
        </header>

        {spec && !showSourcePanel ? (
          <>
            {checkinMode ? (
              checkinEnabled ? (
                <div className={styles.filters}>
                  <Button variant="quiet" size="sm" onClick={() => setLeftView('source')}>
                    Editar o check-in
                  </Button>
                </div>
              ) : null
            ) : (
              <ChartBuilderFilters
                spec={spec}
                roster={chat.roster}
                onPatch={(patch) => void handlePatch(patch)}
                showParticipants={showParticipants}
                grupoLabel={t('grupo', { maiuscula: true })}
                participantesLabel={t('participante', { plural: true, maiuscula: true })}
                conjuntoLabel={t('conjunto', { maiuscula: true })}
                onOpenSource={checkinEnabled ? () => setLeftView('source') : undefined}
              />
            )}
            <ChartBuilderAxisFields
              spec={spec}
              onPatch={(patch) => void handlePatch(patch)}
              className={styles.axes}
            />
          </>
        ) : null}

        <div className={styles.stage}>
          {chart ? (
            <ChartCard
              chart={chart}
              onAction={handleAction}
              className={styles.card}
              showAxis
              hideMenu
              onLocalPeriodChange={setPeriodoLocal}
            />
          ) : (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>
                {creating ? 'Montando o gráfico' : 'Ainda sem rascunho'}
              </p>
              <p className={styles.emptyText}>
                {creating
                  ? 'O modelo já está indo para o canvas. Você pode pedir ajustes no chat em seguida.'
                  : 'Descreva o gráfico no chat ao lado. O Bud monta o modelo e você ajusta os filtros.'}
              </p>
            </div>
          )}
        </div>

        {spec && checkinMode ? (
          <ChartBuilderPreset
            spec={spec}
            roster={checkinRoster}
            onPatch={(patch) => void handlePatch(patch)}
          />
        ) : null}
      </section>

      <RenameChartDialog
        chartTitle={renaming && spec ? spec.titulo : null}
        onCancel={() => setRenaming(false)}
        onConfirm={(title) => {
          if (graphId) chat.store.renameDraft(graphId, title);
          setRenaming(false);
        }}
      />
    </div>
  );
}
