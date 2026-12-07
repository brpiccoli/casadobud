import { runBudTurn } from '@/features/bud/bud.engine';
import type {
  BudBrain,
  BudChatClinicalAction,
  BudChatMessage,
  BudChatToolStep,
  BudTurnResult,
} from '@/features/bud/bud.engine.types';
import { RemoteBudChatError } from '@/features/bud/bud.remoteBrain';
import type { SessionContext } from '@/features/bud/bud.types';

import { bolhaPauseMs, splitIntoBolhas } from './chat.bolhas';
import { ChatAttachmentUploadError, uploadChatAttachments } from './chat.attachments';
import { RESUMO_CHAT_SAMPLE } from '@/features/resumo';

import { CHAT_ANEXO_DISCLAIMER, CHAT_ERROR_REPLY } from './chat.constants';
import type { ChatSession } from './chat.session';
import { toolRotuloLeigo } from './chat.toolLabels';
import type { ChatAttachment } from './chat.types';
import { buildChatHistory, buildEngineMessage } from './chat.utils';

const RESUMO_REQUEST_PATTERN = /\bresumo\b/i;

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

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clinicalFromPending(
  pending: BudTurnResult['pendingConfirmation'],
): BudChatClinicalAction | undefined {
  if (!pending || pending.acao === 'salvar_grafico') return undefined;
  const isCheckin = pending.acao === 'prescrever_checkin';
  return {
    acao: pending.acao,
    acaoId: pending.acao_id,
    titulo: isCheckin ? 'Check-in prescrito' : 'Registro de intervenção',
    resumo: isCheckin
      ? 'Preparei a prescrição. Nada é enviado antes de você confirmar.'
      : 'Preparei o registro. Nada é gravado antes de você confirmar.',
    preview: isCheckin
      ? 'A pessoa vai ver o card de check-in em Atividades. Você pode ajustar depois na visão dela.'
      : 'O registro fica na visão da pessoa e no acompanhamento da instituição.',
    status: 'pending',
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
  };
}

async function revealBolhas(
  store: ChatSession['store'],
  threadKey: string,
  messageId: string,
  bolhas: string[],
  options: { animate: boolean },
): Promise<void> {
  if (bolhas.length === 0) {
    store.updateMessage(threadKey, messageId, {
      bolhas: [],
      visibleBolhaCount: 0,
      activeToolLabel: null,
      status: 'done',
    });
    return;
  }

  // Evita flash: se o texto já veio por texto.delta, aplica as bolhas de uma vez.
  if (!options.animate || bolhas.length === 1) {
    store.updateMessage(threadKey, messageId, {
      bolhas,
      text: bolhas.join('\n\n'),
      visibleBolhaCount: bolhas.length,
      activeToolLabel: null,
      status: 'done',
    });
    return;
  }

  store.updateMessage(threadKey, messageId, {
    bolhas,
    text: '',
    visibleBolhaCount: 0,
    activeToolLabel: null,
    status: 'streaming',
  });

  for (let index = 0; index < bolhas.length; index += 1) {
    if (index > 0) {
      store.updateMessage(threadKey, messageId, {
        activeToolLabel: null,
        status: 'streaming',
      });
      await wait(bolhaPauseMs(bolhas[index - 1] ?? ''));
    }
    store.updateMessage(threadKey, messageId, {
      visibleBolhaCount: index + 1,
      text: bolhas.slice(0, index + 1).join('\n\n'),
      status: index === bolhas.length - 1 ? 'done' : 'streaming',
    });
  }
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
  const hasAttachments = attachments.some(
    (attachment) => attachment.kind === 'image' || attachment.kind === 'file',
  );

  store.appendMessage(
    threadKey,
    buildMessage(createId(), 'user', {
      text,
      attachments: attachments.map(({ id, kind, name }) => ({ id, kind, name })),
    }),
  );
  store.appendMessage(
    threadKey,
    buildMessage(budMessageId, 'bud', {
      status: 'streaming',
      toolSteps: [],
      activeToolLabel: hasAttachments ? 'Lendo o anexo' : null,
      // TODO(catalogo 2.2): tool `ler_anexo` ainda não está no catálogo 2.1 deste repo.
      // Quando entrar (card prompt/catálogo), preencher resumo/pergunta/opcoes via SSE.
      anexoLido: hasAttachments
        ? { resumo: '', disclaimer: CHAT_ANEXO_DISCLAIMER }
        : undefined,
    }),
  );

  let streamed = '';
  let toolSteps: BudChatToolStep[] = [];
  const bolhasFromSse: string[] = [];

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
        // Mantém Digitando / tool label; texto acumulado só para fallback de erro.
        // Bolhas finais entram em revealBolhas (evita flash texto.delta → bolhas).
        store.updateMessage(threadKey, budMessageId, {
          status: 'streaming',
        });
      }
      if (event.type === 'bolha') {
        bolhasFromSse[event.indice] = event.texto;
      }
      if (event.type === 'tool_call') {
        const rotulo = event.rotulo ?? toolRotuloLeigo(event.call.nome);
        const existing = toolSteps.find((step) => step.id === event.call.id);
        toolSteps = existing
          ? toolSteps.map((step) =>
              step.id === event.call.id ? { ...step, rotulo, done: false } : step,
            )
          : [
              ...toolSteps.map((step) => ({ ...step, done: true })),
              { id: event.call.id, rotulo, done: false },
            ];
        store.updateMessage(threadKey, budMessageId, {
          toolSteps,
          activeToolLabel: rotulo,
          status: 'streaming',
        });
      }
      if (event.type === 'tool_result') {
        toolSteps = toolSteps.map((step) =>
          step.id === event.call.id ? { ...step, done: true } : step,
        );
        store.updateMessage(threadKey, budMessageId, {
          toolSteps,
          activeToolLabel: null,
        });
      }
      if (event.type === 'done') result = event.result;
    }
    if (!result) throw new Error('Turno do Bud terminou sem resultado');

    const { drafts } = store.getState();
    // Motor local: demo do bloco visual até `montar_resumo` existir no catálogo.
    // No LLM real, `result.resumo` deve vir da tool/SSE (card prompt/catálogo).
    const resumo =
      result.resumo ??
      (brain === session.localBrain && RESUMO_REQUEST_PATTERN.test(text)
        ? RESUMO_CHAT_SAMPLE
        : undefined);
    const bolhas =
      bolhasFromSse.filter(Boolean).length > 0
        ? bolhasFromSse.filter(Boolean)
        : resumo && !(result.bolhas && result.bolhas.length > 1)
          ? [
              'Aqui está a semana do grupo.',
              'O ponto que mais pede atenção é o sono. Quer ver dia a dia?',
            ]
          : (result.bolhas ?? splitIntoBolhas(result.text));
    const clinicalAction = clinicalFromPending(result.pendingConfirmation);

    store.updateMessage(threadKey, budMessageId, {
      graphIds: result.graphIds,
      redirectGraphId: null,
      confirmationGraphId:
        result.pendingConfirmation?.acao === 'salvar_grafico'
          ? result.pendingConfirmation.grafico_id
          : null,
      alternatives: result.alternatives,
      resumo,
      clinicalAction,
      toolSteps: toolSteps.map((step) => ({ ...step, done: true })),
      activeToolLabel: null,
      graphVersionIndexes: Object.fromEntries(
        result.graphIds.flatMap((graphId) =>
          drafts[graphId] ? [[graphId, drafts[graphId].activeIndex]] : [],
        ),
      ),
      anexoLido: hasAttachments
        ? { resumo: '', disclaimer: CHAT_ANEXO_DISCLAIMER }
        : undefined,
    });

    // Com texto.delta prévio, aplica bolhas de uma vez (sem zerar a UI).
    const animateBolhas = streamed.trim().length === 0 && bolhas.length > 1;
    await revealBolhas(store, threadKey, budMessageId, bolhas, { animate: animateBolhas });

    store.updateThread(threadKey, {
      transcript: result.transcript,
      pendingConfirmation: result.pendingConfirmation,
    });
    return result;
  } catch (error) {
    const errorText = streamed || describeTurnError(error);
    store.updateMessage(threadKey, budMessageId, {
      text: errorText,
      bolhas: splitIntoBolhas(errorText),
      visibleBolhaCount: 1,
      status: 'done',
      activeToolLabel: null,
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
