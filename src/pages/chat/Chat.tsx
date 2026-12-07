import { useEffect, useMemo, useRef, useState } from 'react';
import { SquarePen } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { ChatComposer } from '@/components/chat/ChatComposer';
import { ChatConversationMenu } from '@/components/chat/ChatConversationMenu';
import { ChatDictationBar } from '@/components/chat/ChatDictationBar';
import { ChatThread } from '@/components/chat/ChatThread';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { COMING_SOON_MESSAGE } from '@/constants/feedback';
import { ROUTES, chartBuilderPath, conversationPath } from '@/constants/routes';
import { SAVED_CHART_TOAST_DURATION_MS } from '@/features/charts/charts.constants';
import {
  CHAT_CLINICAL_UNAVAILABLE,
  CHAT_DISCLAIMER,
  CHAT_DICTATION_TITLE,
  CHAT_EMPTY_TITLE,
  CHAT_STREAM_DELAY_MS,
  DICTATION_MESSAGES,
  suggestionsForContext,
} from '@/features/chat/chat.constants';
import {
  CHAT_ATTACHMENT_MAX_COUNT,
  CHAT_ATTACHMENT_REJECTION_MESSAGES,
} from '@/features/chat/chat.attachments';
import { confirmClinicalAction } from '@/features/chat/chat.clinical';
import { runChatTurn, seedChatThread } from '@/features/chat/chat.turn';
import type { ChatAttachment } from '@/features/chat/chat.types';
import {
  appendTranscript,
  buildConversationTitle,
  buildStaffConversationFromThread,
  isThreadStreaming,
  listConversationGraphs,
} from '@/features/chat/chat.utils';
import { CONVERSATION_SEED_PROMPTS } from '@/features/conversations/conversations.mocks';
import { resolveVocabularyTokens } from '@/features/vocabulary/vocabulary.utils';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { useAddDashboardChart } from '@/hooks/useDashboardChartsQuery';
import { useBudSessionContext, useBudState, useChatSession } from '@/hooks/useChatSession';
import { useDictation } from '@/hooks/useDictation';
import {
  useDeleteStaffConversationMutation,
  useSaveStaffConversationMutation,
} from '@/hooks/useStaffConversationMutations';
import { useStaffConversationsQuery } from '@/hooks/useStaffConversationsQuery';
import { toDashboardChart } from '@/features/bud/graphSpec.utils';
import { withChartDensity } from '@/features/charts/densidade';
import { formatLongWeekdayDate } from '@/utils/dateFormat';

import { chatPageStyles as styles } from './Chat.styles';

export function Chat() {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const chat = useChatSession();
  const budState = useBudState(chat.store);
  const baseContext = useBudSessionContext('chat');
  const { tipo, papel, vocabulario } = useVocabulary();
  const { data: conversations = [] } = useStaffConversationsQuery();
  const saveConversation = useSaveStaffConversationMutation();
  const deleteConversation = useDeleteStaffConversationMutation();
  const addDashboardChart = useAddDashboardChart();
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [todayLabel] = useState(() => formatLongWeekdayDate(new Date()));
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [scrollToEndToken, setScrollToEndToken] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dictation = useDictation();

  const suggestions = useMemo(
    () =>
      suggestionsForContext({ tipo, papel }).map((item) => ({
        ...item,
        label: resolveVocabularyTokens(item.label, vocabulario),
      })),
    [tipo, papel, vocabulario],
  );

  useEffect(() => {
    if (!conversationId) return;
    const prompts = CONVERSATION_SEED_PROMPTS[conversationId];
    if (!prompts) return;
    void seedChatThread({ session: chat, threadKey: conversationId, prompts, baseContext });
  }, [baseContext, chat, conversationId]);

  const messages = conversationId ? (budState.threads[conversationId]?.messages ?? []) : [];
  const streaming = isThreadStreaming(messages);
  const hasThread = messages.length > 0;
  const dictating = dictation.isActive;

  const activeConversation = conversations.find(
    (conversation) => conversation.id === conversationId,
  );
  const graphs = listConversationGraphs(messages, budState.drafts);
  const firstUser = messages.find((message) => message.role === 'user');
  const headerTitle =
    activeConversation?.title ??
    (firstUser?.text ? buildConversationTitle(firstUser.text) : 'Nova conversa');

  const persistConversation = (id: string, title?: string) => {
    const previous = conversations.find((conversation) => conversation.id === id);
    const next = buildStaffConversationFromThread(id, chat.store.getThread(id), previous);
    saveConversation.mutate(title ? { ...next, title } : next);
  };

  const goToBuilder = (graphId: string, id: string) => {
    navigate(chartBuilderPath(graphId), { state: { conversationId: id } });
  };

  const handleSubmit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const id = conversationId ?? crypto.randomUUID();
    const pendingAttachments = attachments;
    setDraft('');
    setAttachments([]);
    setLastFailedPrompt(trimmed);
    setScrollToEndToken((token) => token + 1);

    const turn = runChatTurn({
      session: chat,
      threadKey: id,
      text: trimmed,
      baseContext,
      attachments: pendingAttachments,
      streamDelayMs: CHAT_STREAM_DELAY_MS,
    });

    if (!conversationId) {
      saveConversation.mutate({
        id,
        title: buildConversationTitle(trimmed),
        preview: '',
        updatedAt: new Date().toISOString(),
      });
      navigate(conversationPath(id), { replace: true });
    }

    void turn.then((result) => {
      persistConversation(id);
      if (!result) return;
      setLastFailedPrompt(null);
      if (result.savedGraphId) {
        const draft =
          budState.drafts[result.savedGraphId] ?? chat.store.getState().drafts[result.savedGraphId];
        const spec = draft?.versions[draft.activeIndex];
        if (spec) {
          void addDashboardChart(
            withChartDensity(
              toDashboardChart(spec, {
                id: result.savedGraphId,
                footer: 'Salvo agora · criado com o Bud',
                isNew: true,
              }),
            ),
          );
          toast.success('Gráfico salvo no dashboard', {
            duration: SAVED_CHART_TOAST_DURATION_MS,
          });
        }
      }
    });
  };

  const handleAddAttachments = (added: ChatAttachment[]) => {
    if (attachments.length + added.length > CHAT_ATTACHMENT_MAX_COUNT) {
      toast.error(CHAT_ATTACHMENT_REJECTION_MESSAGES.quantidade);
      return;
    }
    setAttachments((current) => [...current, ...added]);
  };

  const handleDictate = async () => {
    const result = await dictation.start();
    if (result === 'unsupported') toast.error(DICTATION_MESSAGES.unsupported);
    if (result === 'denied') toast.error(DICTATION_MESSAGES.denied);
  };

  const handleConfirmDictation = async () => {
    const transcript = await dictation.stop();
    if (!transcript) {
      toast.info(DICTATION_MESSAGES.empty);
      return;
    }
    setDraft((current) => appendTranscript(current, transcript));
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleSendDictation = async () => {
    const transcript = await dictation.stop();
    const next = appendTranscript(draft, transcript).trim();
    if (!next) {
      toast.info(DICTATION_MESSAGES.empty);
      return;
    }
    handleSubmit(next);
  };

  const handleRename = (title: string) => {
    if (!conversationId) return;
    persistConversation(conversationId, title);
    toast.success('Conversa renomeada.');
  };

  const handleDelete = () => {
    if (!conversationId) return;
    chat.store.removeThread(conversationId);
    deleteConversation.mutate(conversationId);
    navigate(ROUTES.chat);
  };

  const handleOpenGraph = (graphId: string) => {
    const id = conversationId ?? graphId;
    goToBuilder(graphId, id);
  };

  const handleSaveGraph = (graphId: string) => {
    const draftState = chat.store.getState().drafts[graphId];
    const spec = draftState?.versions[draftState.activeIndex];
    if (!spec) {
      toast.info(COMING_SOON_MESSAGE);
      return;
    }
    void addDashboardChart(
      withChartDensity(
        toDashboardChart(spec, {
          id: crypto.randomUUID(),
          footer: 'Salvo agora · criado com o Bud',
          isNew: true,
        }),
      ),
    ).then(() => {
      toast.success('Gráfico salvo no dashboard', {
        duration: SAVED_CHART_TOAST_DURATION_MS,
      });
    });
  };

  const handleConfirmClinical = (messageId: string) => {
    if (!conversationId) return;
    const thread = chat.store.getThread(conversationId);
    const message = thread.messages.find((item) => item.id === messageId);
    const action = message?.clinicalAction;
    if (!action || action.status === 'loading') return;

    chat.store.updateMessage(conversationId, messageId, {
      clinicalAction: { ...action, status: 'loading', errorKind: undefined },
    });

    void confirmClinicalAction(action.acaoId).then((result) => {
      if (!result.ok) {
        chat.store.updateMessage(conversationId, messageId, {
          clinicalAction: {
            ...action,
            status: 'error',
            errorKind: result.reason,
          },
        });
        if (result.reason === 'unavailable') {
          toast.info(CHAT_CLINICAL_UNAVAILABLE);
        }
        return;
      }
      chat.store.updateMessage(conversationId, messageId, {
        clinicalAction: { ...action, status: 'done', errorKind: undefined },
      });
      chat.store.updateThread(conversationId, { pendingConfirmation: null });
      chat.store.appendMessage(conversationId, {
        id: crypto.randomUUID(),
        role: 'bud',
        text:
          action.acao === 'prescrever_checkin'
            ? 'Prescrição registrada. Já aparece na visão da pessoa e no acompanhamento.'
            : 'Intervenção registrada. Já aparece na visão da pessoa e no acompanhamento.',
        bolhas: [
          action.acao === 'prescrever_checkin'
            ? 'Prescrição registrada. Já aparece na visão da pessoa e no acompanhamento.'
            : 'Intervenção registrada. Já aparece na visão da pessoa e no acompanhamento.',
        ],
        visibleBolhaCount: 1,
        status: 'done',
        graphIds: [],
        redirectGraphId: null,
        confirmationGraphId: null,
      });
      persistConversation(conversationId);
    });
  };

  const handleCancelClinical = (messageId: string) => {
    if (!conversationId) return;
    const thread = chat.store.getThread(conversationId);
    const message = thread.messages.find((item) => item.id === messageId);
    if (!message?.clinicalAction) return;
    chat.store.updateMessage(conversationId, messageId, {
      clinicalAction: undefined,
    });
    chat.store.updateThread(conversationId, { pendingConfirmation: null });
  };

  const composer = dictating ? (
    <ChatDictationBar
      levels={dictation.levels}
      elapsedMs={dictation.elapsedMs}
      busy={dictation.status === 'transcribing'}
      onCancel={dictation.cancel}
      onConfirm={() => void handleConfirmDictation()}
      onSend={() => void handleSendDictation()}
    />
  ) : (
    <ChatComposer
      value={draft}
      onChange={setDraft}
      onSubmit={handleSubmit}
      attachments={attachments}
      onAddAttachments={handleAddAttachments}
      onRejectAttachment={(rejection) => toast.error(CHAT_ATTACHMENT_REJECTION_MESSAGES[rejection])}
      onRemoveAttachment={(attachmentId) =>
        setAttachments((current) => current.filter((attachment) => attachment.id !== attachmentId))
      }
      onDictate={() => void handleDictate()}
      disabled={streaming}
      textareaRef={textareaRef}
    />
  );

  const showHero = !conversationId && !hasThread && !dictating;
  const composerClassName = dictating ? styles.dictationComposer : styles.composer;

  return (
    <div className={styles.root}>
      {conversationId ? (
        <header className={styles.header}>
          <h1 className={styles.headerTitle}>{headerTitle}</h1>
          <div className={styles.headerActions}>
            <Button
              variant="quiet"
              size="icon-sm"
              onClick={() => navigate(ROUTES.chat)}
              aria-label="Nova conversa"
            >
              <SquarePen />
            </Button>
            <ChatConversationMenu
              title={headerTitle}
              graphs={graphs}
              onRename={handleRename}
              onOpenGraph={handleOpenGraph}
              onDelete={handleDelete}
            />
          </div>
        </header>
      ) : null}

      {showHero ? (
        <section className={styles.hero}>
          <div className={styles.heroContent}>
            <p className={styles.date}>{todayLabel}</p>
            <h2 className={styles.title}>{CHAT_EMPTY_TITLE}</h2>
            {composer}
            <ul className={styles.suggestions} aria-label="Sugestões">
              {suggestions.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <Chip onClick={() => handleSubmit(label)}>
                    <Icon aria-hidden />
                    {label}
                  </Chip>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <div className={styles.thread}>
          {dictating && !hasThread ? (
            <div className={styles.hero}>
              <h2 className={styles.dictationTitle}>{CHAT_DICTATION_TITLE}</h2>
            </div>
          ) : (
            <ChatThread
              messages={messages}
              drafts={budState.drafts}
              onOpenGraph={handleOpenGraph}
              onSaveGraph={handleSaveGraph}
              onPickAlternative={handleSubmit}
              onConfirmClinical={handleConfirmClinical}
              onCancelClinical={handleCancelClinical}
              scrollToEndToken={scrollToEndToken}
              onRetry={
                lastFailedPrompt
                  ? () => {
                      const prompt = lastFailedPrompt;
                      setLastFailedPrompt(null);
                      handleSubmit(prompt);
                    }
                  : undefined
              }
            />
          )}
          <div className={styles.composerShell}>
            <div className={composerClassName}>{composer}</div>
          </div>
        </div>
      )}

      {dictating ? null : <p className={styles.disclaimer}>{CHAT_DISCLAIMER}</p>}
    </div>
  );
}
