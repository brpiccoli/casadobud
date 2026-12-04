import { runBudTurn } from '@/features/bud/bud.engine';
import type { BudBrain, BudChatMessage, BudTurnResult } from '@/features/bud/bud.engine.types';
import { RemoteBudChatError } from '@/features/bud/bud.remoteBrain';
import type { SessionContext } from '@/features/bud/bud.types';

import { ChatAttachmentUploadError, uploadChatAttachments } from './chat.attachments';
import { CHAT_ERROR_REPLY } from './chat.constants';
import type { ChatSession } from './chat.session';
import type { ChatAttachment } from './chat.types';
import { buildChatHistory, buildEngineMessage } from './chat.utils';

export interface RunChatTurnInput {
  session: ChatSession;
  threadKey: string;
  text: string;
  baseContext: SessionContext;
  attachments?: ChatAttachment[];
  streamDelayMs?: number;
  brain?: BudBrain;
}

function buildMessage(
  id: string,
  role: BudChatMessage['role'],
  patch: Partial<BudChatMessage> = {},
): BudChatMessage {
  return {
    id,
    role,
    text: '',
    status: 'done',
    graphIds: [],
    redirectGraphId: null,
    confirmationGraphId: null,
    ...patch,
  };
}

function describeTurnError(error: unknown): string {
  if (error instanceof RemoteBudChatError) return error.userMessage;
  if (error instanceof ChatAttachmentUploadError) return error.message;
  return CHAT_ERROR_REPLY;
}

export async function runChatTurn({
  session,
  threadKey,
  text,
  baseContext,
  attachments = [],
  streamDelayMs = 0,
  brain: brainOverride,
}: RunChatTurnInput): Promise<BudTurnResult | null> {
  const { store, roster, createId } = session;
  const brain = brainOverride ?? session.brain;
  const executor = session.executorFor(threadKey);
  const thread = store.getThread(threadKey);

  const context: SessionContext = {
    ...baseContext,
    historico: buildChatHistory(thread.messages),
    grafico_em_foco: thread.focusGraphId ? executor.getActiveSpec(thread.focusGraphId) : null,
    confirmacao_pendente: thread.pendingConfirmation,
  };

  const budMessageId = createId();
  store.appendMessage(
    threadKey,
    buildMessage(createId(), 'user', {
      text,
      attachments: attachments.map(({ id, kind, name }) => ({ id, kind, name })),
    }),
  );
  store.appendMessage(threadKey, buildMessage(budMessageId, 'bud', { status: 'streaming' }));

  let streamed = '';
  try {
    const brainAttachments = await uploadChatAttachments(
      session.userId,
      attachments,
      session.uploadAttachment,
    );
    let result: BudTurnResult | null = null;
    for await (const event of runBudTurn({
      message: buildEngineMessage(text, attachments),
      context,
      brain,
      executor,
      roster,
      transcript: thread.transcript,
      streamDelayMs,
      attachments: brainAttachments,
      turnId: createId(),
      conversationId: threadKey,
    })) {
      if (event.type === 'text_delta') {
        streamed += event.delta;
        store.updateMessage(threadKey, budMessageId, { text: streamed });
      }
      if (event.type === 'done') result = event.result;
    }
    if (!result) throw new Error('Turno do Bud terminou sem resultado');

    const { drafts } = store.getState();
    store.updateMessage(threadKey, budMessageId, {
      text: result.text,
      status: 'done',
      graphIds: result.graphIds,
      // Spec: o chat nunca redireciona sozinho; "Abrir nos Gráficos" é botão do card inline.
      redirectGraphId: null,
      confirmationGraphId:
        result.pendingConfirmation?.acao === 'salvar_grafico'
          ? result.pendingConfirmation.grafico_id
          : null,
      alternatives: result.alternatives,
      graphVersionIndexes: Object.fromEntries(
        result.graphIds.flatMap((graphId) =>
          drafts[graphId] ? [[graphId, drafts[graphId].activeIndex]] : [],
        ),
      ),
    });
    store.updateThread(threadKey, {
      transcript: result.transcript,
      pendingConfirmation: result.pendingConfirmation,
    });
    return result;
  } catch (error) {
    store.updateMessage(threadKey, budMessageId, {
      text: streamed || describeTurnError(error),
      status: 'done',
    });
    return null;
  }
}

export interface SeedChatThreadInput {
  session: ChatSession;
  threadKey: string;
  prompts: string[];
  baseContext: SessionContext;
}

const seedingThreads = new Set<string>();

export async function seedChatThread({
  session,
  threadKey,
  prompts,
  baseContext,
}: SeedChatThreadInput): Promise<void> {
  if (seedingThreads.has(threadKey) || session.store.getThread(threadKey).messages.length > 0) {
    return;
  }

  seedingThreads.add(threadKey);
  try {
    for (const prompt of prompts) {
      await runChatTurn({
        session,
        threadKey,
        text: prompt,
        baseContext,
        brain: session.localBrain,
      });
    }
  } finally {
    seedingThreads.delete(threadKey);
  }
}
