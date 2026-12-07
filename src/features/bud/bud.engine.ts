import { splitIntoBolhas } from '@/features/chat/chat.bolhas';

import { BUD_MAX_TOOL_ROUNDS } from './bud.constants';
import type {
  BudBrain,
  BudBrainAttachment,
  BudBrainStep,
  BudToolExecutor,
  BudTranscriptItem,
  BudTurnEvent,
  BudTurnResult,
} from './bud.engine.types';
import { sanitizeBudCopy } from './bud.guardrails';
import { buildPendingConfirmation } from './bud.store';
import type { Athlete, BudToolCall, BudToolOutcome, SessionContext } from './bud.types';
import { buildBudSystemPrompt } from './bud.prompt';

export interface RunBudTurnInput {
  message: string;
  context: SessionContext;
  brain: BudBrain;
  executor: BudToolExecutor;
  roster: Athlete[];
  transcript?: BudTranscriptItem[];
  streamDelayMs?: number;
  attachments?: BudBrainAttachment[];
  turnId?: string;
  conversationId?: string;
}

const WORD_CHUNK_PATTERN = /\S+\s*/g;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function applyOutcome(
  result: BudTurnResult,
  outcome: BudToolOutcome,
  executor: BudToolExecutor,
): BudTurnResult {
  if (!outcome.ok) return result;

  switch (outcome.nome) {
    case 'criar_grafico':
    case 'ajustar_grafico': {
      const spec = executor.getActiveSpec(outcome.dados.id);
      return {
        ...result,
        graphIds: [...result.graphIds.filter((id) => id !== outcome.dados.id), outcome.dados.id],
        context: { ...result.context, grafico_em_foco: spec, confirmacao_pendente: null },
      };
    }
    case 'salvar_grafico': {
      if (outcome.dados.status === 'aguardando_confirmacao') {
        return { ...result, pendingConfirmation: buildPendingConfirmation(outcome.dados.id) };
      }
      return {
        ...result,
        savedGraphId: outcome.dados.id,
        pendingConfirmation: null,
        context: { ...result.context, confirmacao_pendente: null },
      };
    }
    case 'descartar_grafico':
      return {
        ...result,
        discardedGraphId: outcome.dados.id,
        graphIds: result.graphIds.filter((id) => id !== outcome.dados.id),
        pendingConfirmation: null,
        context: { ...result.context, grafico_em_foco: null, confirmacao_pendente: null },
      };
    case 'abrir_no_builder':
      return { ...result, openBuilderGraphId: outcome.dados.id };
    case 'confirmar_por_voz':
      return {
        ...result,
        voiceAnswer: outcome.dados.status,
        savedGraphId: outcome.dados.status === 'salvo' ? outcome.dados.id : result.savedGraphId,
        pendingConfirmation: null,
        context: { ...result.context, confirmacao_pendente: null },
      };
    case 'explicar_recusa':
      return { ...result, alternatives: outcome.dados.alternativas };
    case 'prescrever_checkin':
    case 'registrar_intervencao':
      return {
        ...result,
        pendingConfirmation: {
          acao: outcome.nome,
          grafico_id: '',
          acao_id: outcome.dados.acao_id,
          argumentos: {},
        },
      };
    case 'consultar_metricas':
    case 'ferramenta_indisponivel':
      return result;
  }
}

type StepStreamEvent =
  | { kind: 'delta'; delta: string }
  | { kind: 'tool_start'; call: BudToolCall; rotulo?: string };

interface StepPump {
  events: StepStreamEvent[];
  finished: boolean;
  wake: (() => void) | null;
}

async function* runBrainStep(
  brain: BudBrain,
  input: Parameters<BudBrain['step']>[0],
  onDelta: () => string,
): AsyncGenerator<StepStreamEvent, BudBrainStep> {
  const pump: StepPump = { events: [], finished: false, wake: null };
  const stepPromise = brain.step({
    ...input,
    onTextDelta: (delta) => {
      pump.events.push({ kind: 'delta', delta });
      pump.wake?.();
    },
    onToolStart: (call, rotulo) => {
      pump.events.push({ kind: 'tool_start', call, rotulo });
      pump.wake?.();
    },
  });
  void stepPromise
    .then(
      () => undefined,
      () => undefined,
    )
    .then(() => {
      pump.finished = true;
      pump.wake?.();
    });

  let firstDelta = true;
  while (true) {
    while (pump.events.length > 0) {
      const event = pump.events.shift() as StepStreamEvent;
      if (event.kind === 'delta') {
        const delta = firstDelta ? `${onDelta()}${event.delta}` : event.delta;
        firstDelta = false;
        yield { kind: 'delta', delta };
        continue;
      }
      yield event;
    }
    if (pump.finished) break;
    await new Promise<void>((resolve) => {
      pump.wake = resolve;
      if (pump.events.length > 0 || pump.finished) resolve();
    });
    pump.wake = null;
  }
  return stepPromise;
}

export async function* runBudTurn({
  message,
  context,
  brain,
  executor,
  roster,
  transcript = [],
  streamDelayMs = 0,
  attachments,
  turnId = crypto.randomUUID(),
  conversationId,
}: RunBudTurnInput): AsyncGenerator<BudTurnEvent, BudTurnResult> {
  const working: BudTranscriptItem[] = [...transcript, { type: 'user', text: message }];
  const texts: string[] = [];
  let result: BudTurnResult = {
    text: '',
    graphIds: [],
    openBuilderGraphId: null,
    pendingConfirmation: null,
    savedGraphId: null,
    discardedGraphId: null,
    voiceAnswer: null,
    alternatives: [],
    context: {
      ...context,
      historico: [...context.historico, { papel: 'usuario', texto: message }],
    },
    transcript: working,
  };

  const maxRounds = brain.finalRound ? BUD_MAX_TOOL_ROUNDS + 1 : BUD_MAX_TOOL_ROUNDS;

  for (let round = 0; round < maxRounds; round += 1) {
    const stepInput = {
      systemPrompt: buildBudSystemPrompt(result.context, roster),
      context: result.context,
      transcript: working,
      attachments,
      turnId,
      conversationId,
      round: round + 1,
    };
    const separator = () => (texts.length > 0 ? '\n\n' : '');
    const stream = runBrainStep(brain, stepInput, separator);
    let streamed = false;
    const liveToolIds = new Set<string>();
    let step: BudBrainStep;
    while (true) {
      const next = await stream.next();
      if (next.done) {
        step = next.value;
        break;
      }
      if (next.value.kind === 'delta') {
        streamed = true;
        yield { type: 'text_delta', delta: next.value.delta };
        continue;
      }
      liveToolIds.add(next.value.call.id);
      yield { type: 'tool_call', call: next.value.call, rotulo: next.value.rotulo };
    }

    const text = sanitizeBudCopy(step.text.trim());
    if (text) {
      const textSeparator = texts.length > 0 ? '\n\n' : '';
      texts.push(text);
      working.push({ type: 'bud', text });
      if (!streamed && !step.streamed) {
        for (const chunk of `${textSeparator}${text}`.match(WORD_CHUNK_PATTERN) ?? []) {
          if (streamDelayMs > 0) await wait(streamDelayMs);
          yield { type: 'text_delta', delta: chunk };
        }
      }
    }

    if (step.toolCalls.length === 0) break;

    for (const call of step.toolCalls) {
      if (!liveToolIds.has(call.id)) {
        yield { type: 'tool_call', call };
      }
      const outcome = await executor.execute(call, result.context);
      working.push({ type: 'tool_call', call }, { type: 'tool_result', callId: call.id, outcome });
      result = applyOutcome(result, outcome, executor);
      yield { type: 'tool_result', call, outcome };
    }
  }

  const finalText = texts.join('\n\n');
  const bolhas = splitIntoBolhas(finalText);
  result = {
    ...result,
    text: finalText,
    bolhas,
    transcript: working,
    context: {
      ...result.context,
      historico: finalText
        ? [...result.context.historico, { papel: 'bud', texto: finalText }]
        : result.context.historico,
    },
  };
  yield { type: 'done', result };
  return result;
}
