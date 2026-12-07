import type { CheckinChartSource } from '@/features/checkins/checkins.types';

import { formatCategoriaPermitida } from './bud.constants';
import { readSseFrames } from './bud.sse';
import type { BudBrain, BudBrainInput, BudBrainStep, BudTranscriptItem } from './bud.engine.types';
import type { RemoteBudBrainOptions } from './bud.remoteBrain.types';
import {
  fromCanonicalCall,
  toCanonicalCall,
  toCanonicalResult,
  type BudSeriesResolver,
} from './bud.toolMap';
import { isIllustrativeData } from './bud.guardrails';
import type { BudToolCall, BudUnavailableReason, SessionContext } from './bud.types';

const DEFAULT_TIMEOUT_MS = 60_000;

const PERIOD_PRESETS: Record<string, string> = {
  last7Days: '7d',
  last30Days: '30d',
  last90Days: '90d',
  season: 'ciclo',
  custom: 'custom',
};

export const REMOTE_CHAT_FALLBACK_MESSAGE =
  'Não consegui buscar a resposta agora. Tenta de novo em instantes.';

export class RemoteBudChatError extends Error {
  readonly code: string;
  readonly userMessage: string;

  constructor(code: string, userMessage: string) {
    super(`${code}: ${userMessage}`);
    this.name = 'RemoteBudChatError';
    this.code = code;
    this.userMessage = userMessage;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJson(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function buildScreenContext(
  context: SessionContext,
  roster: RemoteBudBrainOptions['roster'],
  checkins: CheckinChartSource[],
) {
  const focus = context.grafico_em_foco;
  return {
    tela: context.tela_atual,
    participante_em_foco:
      context.selecao_atual.atletas.length === 1 ? context.selecao_atual.atletas[0] : null,
    grupo_ids_selecionados: context.selecao_atual.categoria,
    rascunho_em_foco: focus
      ? { rascunho_id: focus.id, versao: focus.versao, titulo: focus.titulo }
      : null,
    periodo_global: {
      preset: PERIOD_PRESETS[context.dashboard.periodo_global] ?? context.dashboard.periodo_global,
    },
    dados_modo: context.dados_modo,
    categorias_permitidas: context.usuario.categorias_permitidas.map(formatCategoriaPermitida),
    roster: roster.map(({ id, nome, categoria }) => ({ id, nome, categoria })),
    checkins: checkins.map(({ modeloId, nome, itens }) => ({
      modelo_id: modeloId,
      nome,
      itens: itens.map((item) => ({ id: item.id, rotulo: item.label })),
    })),
  };
}

function buildHistory(transcript: BudTranscriptItem[], resolver: BudSeriesResolver) {
  return transcript.map((item) => {
    if (item.type === 'user') return { tipo: 'user', texto: item.text };
    if (item.type === 'bud') return { tipo: 'bud', texto: item.text };
    if (item.type === 'tool_call') {
      const { nome, argumentos } = toCanonicalCall(item.call);
      return { tipo: 'tool_call', id: item.call.id, nome, argumentos };
    }
    return {
      tipo: 'tool_result',
      id: item.callId,
      resultado: toCanonicalResult(item.outcome, resolver),
    };
  });
}

function lastUserText(transcript: BudTranscriptItem[]): string {
  const last = transcript.findLast((item) => item.type === 'user');
  return last?.type === 'user' ? last.text : '';
}

function parseUnavailable(value: unknown): BudUnavailableReason | null {
  return value === 'trilha_indisponivel' || value === 'integracao_pendente' ? value : null;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createRemoteBudBrain(options: RemoteBudBrainOptions): BudBrain {
  const conversations = new Map<string, string>();

  const resolveConversationId = (input: BudBrainInput): string => {
    const key = input.conversationId ?? input.turnId ?? '';
    if (UUID_PATTERN.test(key)) return key;
    const existing = conversations.get(key);
    if (existing) return existing;
    const created = crypto.randomUUID();
    conversations.set(key, created);
    return created;
  };

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const step = async (input: BudBrainInput): Promise<BudBrainStep> => {
    const token = await options.getAccessToken();
    if (!token) throw new RemoteBudChatError('NAO_AUTENTICADO', REMOTE_CHAT_FALLBACK_MESSAGE);

    const resolver: BudSeriesResolver = {
      getVersion: (graphId, version) => {
        const spec = options.store
          .getState()
          .drafts[graphId]?.versions.find((candidate) => candidate.versao === version);
        if (!spec) return null;
        return {
          series: spec.series,
          ilustrativo: isIllustrativeData(input.context.dados_modo),
          fonte: spec.fonte ?? 'metrica',
          salvavel: spec.fonte !== 'anexo',
        };
      },
    };

    const checkins = (await options.getCheckinSources?.().catch(() => [])) ?? [];

    const body = {
      acao: 'turno',
      conversa_id: resolveConversationId(input),
      cliente_turno_id: input.turnId ?? crypto.randomUUID(),
      rodada: input.round ?? 1,
      mensagem: lastUserText(input.transcript),
      modo: input.context.modo === 'texto' ? 'texto' : 'ditado',
      origem: input.context.tela_atual === 'builder' ? 'builder' : 'chat',
      contexto_tela: buildScreenContext(input.context, options.roster, checkins),
      historico: buildHistory(input.transcript, resolver),
      anexos: (input.attachments ?? []).map(({ id, name, mime, storagePath }) => ({
        id,
        nome: name,
        mime,
        storage_path: storagePath,
      })),
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(options.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...(options.apiKey ? { apikey: options.apiKey } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => null);
        const code =
          isRecord(payload) && typeof payload.codigo === 'string' ? payload.codigo : 'ERRO_HTTP';
        throw new RemoteBudChatError(code, REMOTE_CHAT_FALLBACK_MESSAGE);
      }

      let text = '';
      const bolhas: string[] = [];
      const toolCalls: BudToolCall[] = [];
      let finished = false;

      for await (const frame of readSseFrames(response.body)) {
        const data = parseJson(frame.data);
        if (!data) continue;

        if (frame.event === 'texto.delta' && typeof data.t === 'string') {
          text += data.t;
          input.onTextDelta?.(data.t);
        }
        if (
          frame.event === 'bolha.nova' &&
          typeof data.indice === 'number' &&
          typeof data.texto === 'string'
        ) {
          bolhas[data.indice] = data.texto;
        }
        if (
          frame.event === 'tool.inicio' &&
          typeof data.tool_call_id === 'string' &&
          typeof data.tool === 'string'
        ) {
          // Tools servidor já resolvidas no edge (seed/stub 2.2) — não reexecutar no cliente.
          if (isRecord(data.resultado) && data.execucao === 'servidor') {
            toolCalls.push({
              id: data.tool_call_id,
              nome: 'ferramenta_indisponivel',
              argumentos: {
                ferramenta: data.tool,
                motivo: data.resultado.ok === false ? 'erro_estruturado' : 'integracao_pendente',
                argumentos: {
                  original: data.argumentos,
                  resultado: data.resultado,
                  ...(data.resultado.ok === false ? { erro: data.resultado.erro } : {}),
                },
              },
            });
            continue;
          }
          const rotulo =
            typeof data.rotulo_leigo === 'string' ? data.rotulo_leigo : undefined;
          if (isRecord(data.resultado) && data.resultado.ok === false) {
            const failedCall: BudToolCall = {
              id: data.tool_call_id,
              nome: 'ferramenta_indisponivel',
              argumentos: {
                ferramenta: data.tool,
                motivo: 'erro_estruturado',
                argumentos: {
                  original: data.argumentos,
                  erro: data.resultado.erro,
                },
              },
            };
            toolCalls.push(failedCall);
            input.onToolStart?.(failedCall, rotulo);
            continue;
          }
          const call = fromCanonicalCall(
            data.tool_call_id,
            data.tool,
            data.argumentos,
            parseUnavailable(data.motivo_indisponivel),
          );
          toolCalls.push(call);
          input.onToolStart?.(call, rotulo);
        }
        if (frame.event === 'texto.bolha' && typeof data.t === 'string') {
          // Bolhas 2.2: o cliente pode trocar o texto acumulado no fim; deltas já vieram.
          if (typeof data.i === 'number' && data.i === 0) text = data.t;
          else if (text) text = `${text}\n\n${data.t}`;
          else text = data.t;
        }
        if (frame.event === 'erro') {
          throw new RemoteBudChatError(
            typeof data.codigo === 'string' ? data.codigo : 'ERRO',
            typeof data.mensagem_usuario === 'string'
              ? data.mensagem_usuario
              : REMOTE_CHAT_FALLBACK_MESSAGE,
          );
        }
        if (frame.event === 'turno.fim') finished = true;
      }

      if (!finished)
        throw new RemoteBudChatError('STREAM_INTERROMPIDO', REMOTE_CHAT_FALLBACK_MESSAGE);
      const fromBolhas = bolhas.filter(Boolean);
      const finalText = fromBolhas.length > 0 ? fromBolhas.join('\n\n') : text;
      return { text: finalText, toolCalls, streamed: true };
    } catch (error) {
      if (error instanceof RemoteBudChatError) throw error;
      throw new RemoteBudChatError('REDE', REMOTE_CHAT_FALLBACK_MESSAGE);
    } finally {
      clearTimeout(timer);
    }
  };

  return { step, finalRound: true };
}
