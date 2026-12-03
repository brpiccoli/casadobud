import type { HistoricoItem, OpenAiToolDefinition } from './types.ts';

export const OPENAI_MODEL = 'gpt-4.1-2025-04-14';

export const OPENAI_CHAT_URL = 'https://api.openai.com/v1/chat/completions';

export const MAX_HISTORICO_ITENS = 60;

export type OpenAiContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }
  | { type: 'file'; file: { filename: string; file_data: string } };

export interface OpenAiToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export type OpenAiMessage =
  | { role: 'system'; content: string }
  | { role: 'user'; content: string | OpenAiContentPart[] }
  | { role: 'assistant'; content: string | null; tool_calls?: OpenAiToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

export interface AnexoConteudo {
  nome: string;
  mime: string;
  base64: string;
}

export function anexoToPart(anexo: AnexoConteudo): OpenAiContentPart {
  const dataUrl = `data:${anexo.mime};base64,${anexo.base64}`;
  if (anexo.mime.startsWith('image/')) return { type: 'image_url', image_url: { url: dataUrl } };
  return { type: 'file', file: { filename: anexo.nome, file_data: dataUrl } };
}

export function buildMessages(
  systemPrompt: string,
  historico: HistoricoItem[],
  anexos: AnexoConteudo[],
): OpenAiMessage[] {
  const recortado = historico.slice(-MAX_HISTORICO_ITENS);
  const lastUserIndex = recortado.findLastIndex((item) => item.tipo === 'user');
  const messages: OpenAiMessage[] = [{ role: 'system', content: systemPrompt }];
  let pendingText: string | null = null;
  let pendingCalls: OpenAiToolCall[] = [];

  const flushAssistant = () => {
    if (pendingText === null && pendingCalls.length === 0) return;
    messages.push({
      role: 'assistant',
      content: pendingText,
      ...(pendingCalls.length > 0 ? { tool_calls: pendingCalls } : {}),
    });
    pendingText = null;
    pendingCalls = [];
  };

  recortado.forEach((item, index) => {
    if (item.tipo === 'user') {
      flushAssistant();
      const parts =
        index === lastUserIndex && anexos.length > 0
          ? [{ type: 'text' as const, text: item.texto }, ...anexos.map(anexoToPart)]
          : null;
      messages.push({ role: 'user', content: parts ?? item.texto });
      return;
    }
    if (item.tipo === 'bud') {
      if (pendingCalls.length > 0) flushAssistant();
      pendingText = pendingText ? `${pendingText}\n\n${item.texto}` : item.texto;
      return;
    }
    if (item.tipo === 'tool_call') {
      pendingCalls.push({
        id: item.id,
        type: 'function',
        function: { name: item.nome, arguments: JSON.stringify(item.argumentos ?? {}) },
      });
      return;
    }
    flushAssistant();
    messages.push({
      role: 'tool',
      tool_call_id: item.id,
      content: JSON.stringify(item.resultado ?? {}),
    });
  });
  flushAssistant();

  return sanitizeToolPairs(messages);
}

function sanitizeToolPairs(messages: OpenAiMessage[]): OpenAiMessage[] {
  const answered = new Set(
    messages.flatMap((message) => (message.role === 'tool' ? [message.tool_call_id] : [])),
  );
  const requested = new Set(
    messages.flatMap((message) =>
      message.role === 'assistant' ? (message.tool_calls ?? []).map((call) => call.id) : [],
    ),
  );

  return messages.flatMap((message): OpenAiMessage[] => {
    if (message.role === 'tool') return requested.has(message.tool_call_id) ? [message] : [];
    if (message.role !== 'assistant' || !message.tool_calls) return [message];
    const calls = message.tool_calls.filter((call) => answered.has(call.id));
    if (calls.length > 0) return [{ ...message, tool_calls: calls }];
    return message.content ? [{ role: 'assistant', content: message.content }] : [];
  });
}

export interface ChatCompletionRequest {
  messages: OpenAiMessage[];
  tools: OpenAiToolDefinition[];
  toolChoice: 'auto' | 'none';
  userId: string;
}

export function buildCompletionPayload({
  messages,
  tools,
  toolChoice,
  userId,
}: ChatCompletionRequest): Record<string, unknown> {
  const withTools = tools.length > 0 && toolChoice !== 'none';
  return {
    model: OPENAI_MODEL,
    stream: true,
    stream_options: { include_usage: true },
    temperature: 0.3,
    user: userId,
    messages,
    ...(withTools ? { tools, tool_choice: 'auto', parallel_tool_calls: true } : {}),
  };
}

export interface StreamedToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface CompletionUsage {
  tokensIn: number;
  tokensOut: number;
}

export interface CompletionStreamHandlers {
  onTextDelta: (delta: string) => void | Promise<void>;
}

export interface CompletionResult {
  text: string;
  toolCalls: StreamedToolCall[];
  usage: CompletionUsage;
  finishReason: string | null;
  firstTokenMs: number | null;
}

interface ChunkChoiceDelta {
  content?: string | null;
  tool_calls?: {
    index: number;
    id?: string;
    function?: { name?: string; arguments?: string };
  }[];
}

interface CompletionChunk {
  choices?: { delta?: ChunkChoiceDelta; finish_reason?: string | null }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
}

export async function* readSseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let separator = buffer.indexOf('\n\n');
    while (separator !== -1) {
      const block = buffer.slice(0, separator);
      buffer = buffer.slice(separator + 2);
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n');
      if (data) yield data;
      separator = buffer.indexOf('\n\n');
    }
  }
}

export async function consumeCompletionStream(
  body: ReadableStream<Uint8Array>,
  handlers: CompletionStreamHandlers,
  now: () => number = () => Date.now(),
): Promise<CompletionResult> {
  const startedAt = now();
  const calls = new Map<number, StreamedToolCall>();
  let text = '';
  let finishReason: string | null = null;
  let firstTokenMs: number | null = null;
  const usage: CompletionUsage = { tokensIn: 0, tokensOut: 0 };

  for await (const data of readSseData(body)) {
    if (data === '[DONE]') break;
    const chunk = JSON.parse(data) as CompletionChunk;
    if (chunk.usage) {
      usage.tokensIn = chunk.usage.prompt_tokens ?? 0;
      usage.tokensOut = chunk.usage.completion_tokens ?? 0;
    }
    const choice = chunk.choices?.[0];
    if (!choice) continue;
    if (choice.finish_reason) finishReason = choice.finish_reason;
    const delta = choice.delta;
    if (delta?.content) {
      if (firstTokenMs === null) firstTokenMs = now() - startedAt;
      text += delta.content;
      await handlers.onTextDelta(delta.content);
    }
    for (const call of delta?.tool_calls ?? []) {
      const current = calls.get(call.index) ?? { id: '', name: '', arguments: '' };
      calls.set(call.index, {
        id: call.id ?? current.id,
        name: call.function?.name ?? current.name,
        arguments: current.arguments + (call.function?.arguments ?? ''),
      });
    }
  }

  return {
    text,
    toolCalls: [...calls.entries()].sort(([a], [b]) => a - b).map(([, call]) => call),
    usage,
    finishReason,
    firstTokenMs,
  };
}

export function parseToolArguments(raw: string): unknown {
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const DASH_SEPARATOR = /\s*[—–]\s*|\s+-\s+/g;

export function createDashFilter(): {
  push: (delta: string) => string;
  flush: () => string;
} {
  let pending = '';
  return {
    push: (delta) => {
      pending += delta;
      const boundary = Math.max(pending.lastIndexOf(' '), pending.lastIndexOf('\n'));
      if (boundary === -1) return '';
      const ready = pending.slice(0, boundary + 1);
      pending = pending.slice(boundary + 1);
      return ready.replace(DASH_SEPARATOR, ', ');
    },
    flush: () => {
      const rest = pending;
      pending = '';
      return rest.replace(DASH_SEPARATOR, ', ');
    },
  };
}
