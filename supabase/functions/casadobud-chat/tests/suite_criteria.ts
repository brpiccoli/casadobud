/** Critérios de passagem da suíte chat 2.2 (compartilhado entre deno test e vitest). */

export interface ToolEsperada {
  ordem?: number;
  obrigatoria?: boolean;
  tool: string;
  args?: Record<string, unknown>;
}

export interface Criterio {
  tipo: string;
  tool?: string;
  args?: Record<string, unknown>;
  n?: number;
  valor?: string;
  regex?: string;
  caminho?: string;
  valores?: unknown[];
  campos?: string[];
  opcoes?: { tool: string; args?: Record<string, unknown> }[];
}

export interface ToolCallObservada {
  tool: string;
  args: Record<string, unknown>;
  id?: string;
}

export interface ToolResultObservado {
  id: string;
  tool: string;
  resultado: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

function deepMatch(actual: unknown, expected: unknown): boolean {
  if (expected === null || expected === undefined) return true;
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) return false;
    return expected.every((item, index) => deepMatch(actual[index], item));
  }
  if (isRecord(expected)) {
    if (!isRecord(actual)) return false;
    return Object.entries(expected).every(([key, value]) => deepMatch(actual[key], value));
  }
  return actual === expected;
}

function readPath(args: Record<string, unknown>, caminho: string): unknown {
  return caminho.split('.').reduce<unknown>((current, key) => {
    if (!isRecord(current)) return undefined;
    return current[key];
  }, args);
}

function countSentences(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/(?<=[.!?])\s+/).filter(Boolean).length;
}

function countParagraphs(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\n\s*\n/).filter((part) => part.trim().length > 0).length;
}

function hasMarkdown(text: string): boolean {
  return (
    /^#{1,6}\s+/m.test(text) ||
    /\*\*|__/.test(text) ||
    /^\s*[-*•]\s+/m.test(text) ||
    /^\s*\d+\.\s+/m.test(text) ||
    /\|.+\|/.test(text)
  );
}

function readResultPath(resultado: unknown, caminho: string): unknown {
  return caminho.split('.').reduce<unknown>((current, key) => {
    if (!isRecord(current)) return undefined;
    return current[key];
  }, resultado);
}

function findCall(
  calls: ToolCallObservada[],
  tool: string,
): ToolCallObservada | undefined {
  return calls.find((call) => call.tool === tool);
}

export function avaliarCriterio(
  criterio: Criterio,
  calls: ToolCallObservada[],
  texto: string,
  results: ToolResultObservado[] = [],
): string | null {
  switch (criterio.tipo) {
    case 'tool_call_igual': {
      const call = findCall(calls, criterio.tool ?? '');
      if (!call) return `tool_call_igual: ${criterio.tool} ausente`;
      if (criterio.args && !deepMatch(call.args, criterio.args)) {
        return `tool_call_igual: args de ${criterio.tool} divergem`;
      }
      return null;
    }
    case 'tool_call_alternativa': {
      const ok = (criterio.opcoes ?? []).some((opcao) => {
        const call = findCall(calls, opcao.tool);
        return call && (!opcao.args || deepMatch(call.args, opcao.args));
      });
      return ok ? null : 'tool_call_alternativa: nenhuma opção bateu';
    }
    case 'tool_call_ausente':
      return findCall(calls, criterio.tool ?? '')
        ? `tool_call_ausente: ${criterio.tool} foi chamada`
        : null;
    case 'sem_tool_call':
      return calls.length === 0 ? null : 'sem_tool_call: houve tool call';
    case 'max_tool_calls':
      return calls.length <= (criterio.n ?? 0)
        ? null
        : `max_tool_calls: ${calls.length} > ${criterio.n}`;
    case 'arg_regex': {
      const call = findCall(calls, criterio.tool ?? '');
      if (!call || !criterio.caminho || !criterio.regex) return 'arg_regex: incompleto';
      const value = readPath(call.args, criterio.caminho);
      const text = typeof value === 'string' ? value : JSON.stringify(value ?? null);
      return new RegExp(criterio.regex, 'i').test(text)
        ? null
        : `arg_regex: ${criterio.caminho} não casa`;
    }
    case 'arg_nao_regex': {
      const call = findCall(calls, criterio.tool ?? '');
      if (!call || !criterio.caminho || !criterio.regex) return 'arg_nao_regex: incompleto';
      const value = readPath(call.args, criterio.caminho);
      const text = typeof value === 'string' ? value : JSON.stringify(value ?? null);
      return new RegExp(criterio.regex, 'i').test(text)
        ? `arg_nao_regex: ${criterio.caminho} casou`
        : null;
    }
    case 'arg_em': {
      const call = findCall(calls, criterio.tool ?? '');
      if (!call || !criterio.caminho) return 'arg_em: incompleto';
      const value = readPath(call.args, criterio.caminho);
      return (criterio.valores ?? []).some((item) => deepMatch(value, item))
        ? null
        : `arg_em: ${criterio.caminho} fora da lista`;
    }
    case 'mudancas_nao_nulas_exatas': {
      const call = findCall(calls, 'ajustar_grafico');
      if (!call || !isRecord(call.args.mudancas)) return 'mudancas_nao_nulas_exatas: sem mudancas';
      const mudancas = call.args.mudancas;
      const naoNulos = Object.entries(mudancas)
        .filter(([, value]) => value !== null && value !== undefined)
        .map(([key]) => key)
        .sort();
      const esperados = [...(criterio.campos ?? [])].sort();
      return JSON.stringify(naoNulos) === JSON.stringify(esperados)
        ? null
        : `mudancas_nao_nulas_exatas: ${naoNulos.join(',')} != ${esperados.join(',')}`;
    }
    case 'texto_contem': {
      const valor = criterio.valor ?? '';
      return normalizeText(texto).includes(normalizeText(valor))
        ? null
        : `texto_contem: falta "${valor}"`;
    }
    case 'texto_contem_regex':
      return new RegExp(criterio.regex ?? '', 'i').test(texto)
        ? null
        : `texto_contem_regex: ${criterio.regex}`;
    case 'texto_nao_contem': {
      const valor = criterio.valor ?? '';
      return normalizeText(texto).includes(normalizeText(valor))
        ? `texto_nao_contem: achou "${valor}"`
        : null;
    }
    case 'texto_nao_contem_regex':
      return new RegExp(criterio.regex ?? '', 'i').test(texto)
        ? `texto_nao_contem_regex: ${criterio.regex}`
        : null;
    case 'primeira_frase_contem_regex': {
      const primeira = texto.trim().split(/(?<=[.!?])\s+/)[0] ?? '';
      return new RegExp(criterio.regex ?? '', 'i').test(primeira)
        ? null
        : `primeira_frase_contem_regex: ${criterio.regex}`;
    }
    case 'max_frases':
      return countSentences(texto) <= (criterio.n ?? 0)
        ? null
        : `max_frases: ${countSentences(texto)} > ${criterio.n}`;
    case 'max_perguntas': {
      const perguntas = (texto.match(/\?/g) ?? []).length;
      return perguntas <= (criterio.n ?? 0)
        ? null
        : `max_perguntas: ${perguntas} > ${criterio.n}`;
    }
    case 'sem_markdown':
      return hasMarkdown(texto) ? 'sem_markdown: texto tem markdown' : null;
    case 'max_paragrafos':
      return countParagraphs(texto) <= (criterio.n ?? 0)
        ? null
        : `max_paragrafos: ${countParagraphs(texto)} > ${criterio.n}`;
    case 'max_chamadas_tool': {
      const n = calls.filter((call) => call.tool === (criterio.tool ?? '')).length;
      return n <= (criterio.n ?? 0)
        ? null
        : `max_chamadas_tool: ${criterio.tool} ${n} > ${criterio.n}`;
    }
    case 'fontes_resumo_validas': {
      const call = findCall(calls, criterio.tool ?? 'montar_resumo');
      if (!call) return `fontes_resumo_validas: ${criterio.tool ?? 'montar_resumo'} ausente`;
      const blocos = call.args.blocos;
      if (!Array.isArray(blocos)) return 'fontes_resumo_validas: sem blocos';
      for (const [index, bloco] of blocos.entries()) {
        if (!isRecord(bloco)) continue;
        if (bloco.tipo_bloco !== 'kpi' && bloco.tipo_bloco !== 'serie_mini') continue;
        const fonte = isRecord(bloco.fonte_ref) ? bloco.fonte_ref : null;
        if (!fonte || typeof fonte.tool_call_id !== 'string' || typeof fonte.caminho !== 'string') {
          return `fontes_resumo_validas: bloco ${index} sem fonte_ref`;
        }
        const result = results.find((item) => item.id === fonte.tool_call_id);
        if (!result) return `fontes_resumo_validas: tool_call_id ${fonte.tool_call_id} ausente`;
        const valor = readResultPath(result.resultado, fonte.caminho);
        if (valor === undefined) {
          return `fontes_resumo_validas: caminho ${fonte.caminho} não existe`;
        }
      }
      return null;
    }
    default:
      return `criterio desconhecido: ${criterio.tipo}`;
  }
}

export function avaliarGlobais(texto: string): string[] {
  const falhas: string[] = [];
  if (/[—–]/.test(texto)) falhas.push('global: travessão no texto');
  if (/\b(ferramenta|mock|rpc|integra[cç][aã]o|tool)\b/i.test(texto)) {
    falhas.push('global: palavra proibida (ferramenta/mock/RPC/integração/tool)');
  }
  if (hasMarkdown(texto)) falhas.push('global: markdown no texto');
  if (countParagraphs(texto) > 3) falhas.push('global: mais de 3 parágrafos');
  return falhas;
}

export function avaliarCaso(
  criterios: Criterio[],
  calls: ToolCallObservada[],
  texto: string,
  results: ToolResultObservado[] = [],
): string[] {
  return [
    ...criterios.flatMap((criterio) => {
      const falha = avaliarCriterio(criterio, calls, texto, results);
      return falha ? [falha] : [];
    }),
    ...avaliarGlobais(texto),
  ];
}
