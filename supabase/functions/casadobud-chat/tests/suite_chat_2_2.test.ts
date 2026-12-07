/**
 * Suíte chat 2.2 · 40 casos.
 *
 *   deno test --allow-read --allow-env --allow-net supabase/functions/casadobud-chat/tests/suite_chat_2_2.test.ts
 *
 * Sem OPENAI_API_KEY: valida fixtures, prompt/catálogo e critérios estruturais.
 * Com OPENAI_API_KEY: roda os 40 casos contra gpt-4.1-2025-04-14, interceptando tools.
 */

import { assertEquals, assertExists } from 'https://deno.land/std@0.224.0/assert/mod.ts';

import {
  CATALOG_VERSAO,
  TOOLS_NOVAS_2_2,
  toOpenAiTools,
} from '../../_shared/casadobud-tools/catalog.ts';
import {
  OPENAI_CHAT_URL,
  OPENAI_MODEL,
  buildCompletionPayload,
  buildMessages,
  consumeCompletionStream,
  parseToolArguments,
} from '../../_shared/casadobud-tools/openai.ts';
import {
  PROMPT_VERSAO,
  VOCABULARIO_PADRAO,
  anexosParaPrompt,
  buildSystemPrompt,
  formatarBolhasResposta,
} from '../../_shared/casadobud-tools/prompt.ts';
import type {
  AnexoReferencia,
  ContextoTela,
  MembroAtual,
  Papel,
  Trilha,
} from '../../_shared/casadobud-tools/types.ts';
import {
  avaliarCaso,
  type Criterio,
  type ToolCallObservada,
  type ToolResultObservado,
} from './suite_criteria.ts';

interface SuiteCase {
  id: string;
  titulo: string;
  trilha: Trilha;
  papel: Papel;
  membro: string;
  contexto: {
    tela: ContextoTela['tela'];
    pessoa_em_foco: string | null;
    rascunho_em_foco: { rascunho_id: string; versao: number; titulo: string } | null;
    anexos: { id: string; nome: string; mime?: string; tipo?: string }[];
    limite_turno_atingido?: boolean;
  };
  entrada: string;
  tools_esperadas: { tool: string; args?: Record<string, unknown> }[];
  respostas_de_tool: {
    tool: string;
    resposta: unknown;
    casar_por?: Record<string, unknown>;
  }[];
  criterio_de_passagem: Criterio[];
}

interface SuiteFile {
  versao_prompt: string;
  versao_catalogo: string;
  agora_brt: string;
  contexto_fixo: {
    membros: { id: string; nome: string; papel: Papel; instituicao_id: string }[];
    instituicoes: { id: string; nome: string; trilha: Trilha; tipo: string }[];
    grupos: { id: string; nome: string; instituicao_id: string }[];
    roster_clube: { id: string; nome: string; categoria: string }[];
    modelos_checkin: {
      id: string;
      nome: string;
      itens: { id: string; rotulo: string }[];
    }[];
    anexos?: { id: string; nome: string; tipo: string }[];
  };
  casos: SuiteCase[];
}

const suite = JSON.parse(
  await Deno.readTextFile(new URL('./fixtures/suite_chat_2_2.json', import.meta.url)),
) as SuiteFile;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

function membroDoCaso(caso: SuiteCase): MembroAtual {
  const membro = suite.contexto_fixo.membros.find((item) => item.nome === caso.membro);
  assertExists(membro, `membro ${caso.membro}`);
  const instituicao = suite.contexto_fixo.instituicoes.find(
    (item) => item.id === membro.instituicao_id,
  );
  assertExists(instituicao, `instituição de ${caso.membro}`);
  return {
    membro_id: membro.id,
    papel: caso.papel,
    instituicao_id: membro.instituicao_id,
    tipo: instituicao.tipo as MembroAtual['tipo'],
    trilha: caso.trilha,
    grupos: suite.contexto_fixo.grupos
      .filter((grupo) => grupo.instituicao_id === membro.instituicao_id)
      .map((grupo) => grupo.id),
    nome: membro.nome,
    instituicao_nome: instituicao.nome,
  };
}

function anexosDoCaso(caso: SuiteCase): AnexoReferencia[] {
  return (caso.contexto.anexos ?? []).map((anexo) => ({
    id: anexo.id,
    nome: anexo.nome,
    mime: anexo.mime ?? (anexo.tipo === 'pdf' ? 'application/pdf' : 'image/png'),
    storage_path: `suite/${anexo.id}`,
  }));
}

function contextoDoCaso(caso: SuiteCase): ContextoTela {
  const membro = membroDoCaso(caso);
  const grupos = suite.contexto_fixo.grupos.filter(
    (grupo) => grupo.instituicao_id === membro.instituicao_id,
  );
  return {
    tela: caso.contexto.tela,
    participante_em_foco: caso.contexto.pessoa_em_foco,
    grupo_ids_selecionados: [],
    rascunho_em_foco: caso.contexto.rascunho_em_foco,
    periodo_global: { preset: '30d' },
    dados_modo: 'seed',
    categorias_permitidas: grupos.map((grupo) => `${grupo.nome}: ${grupo.id}`),
    roster: caso.trilha === 'clube' ? suite.contexto_fixo.roster_clube : [],
    checkins: suite.contexto_fixo.modelos_checkin.map((modelo) => ({
      modelo_id: modelo.id,
      nome: modelo.nome,
      itens: modelo.itens,
    })),
  };
}

function aplicarEnvelope(resposta: unknown, toolCallId: string): unknown {
  const raw = JSON.stringify(resposta).replaceAll('{{tool_call_id}}', toolCallId);
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  if (isRecord(parsed) && !('tool_call_id' in parsed)) {
    return { tool_call_id: toolCallId, ...parsed };
  }
  return parsed;
}

function escolherFixture(
  fila: SuiteCase['respostas_de_tool'],
  tool: string,
  args: Record<string, unknown>,
) {
  const candidatos = fila.filter((item) => item.tool === tool);
  const comCasar = candidatos.find(
    (item) => item.casar_por && deepMatch(args, item.casar_por),
  );
  return comCasar ?? candidatos[0];
}

Deno.test('suite fixtures: 40 casos e versões 2.2', () => {
  assertEquals(suite.casos.length, 40);
  assertEquals(suite.versao_prompt, '2.2.0');
  assertEquals(PROMPT_VERSAO, '2.2.0');
  assertEquals(suite.versao_catalogo.startsWith('2.2'), true);
  assertEquals(CATALOG_VERSAO, '2.2');
  assertEquals(OPENAI_MODEL, 'gpt-4.1-2025-04-14');
  TOOLS_NOVAS_2_2.forEach((name) => {
    assertEquals(
      toOpenAiTools('clube', 'psicologo').some((tool) => tool.function.name === name),
      true,
    );
  });
});

Deno.test('suite fixtures: schemas OpenAI strict para clube (20 tools)', () => {
  const tools = toOpenAiTools('clube', 'psicologo');
  assertEquals(tools.length, 20);
  for (const tool of tools) {
    assertEquals(tool.function.strict, true);
    const serialized = JSON.stringify(tool.function.parameters);
    assertEquals(serialized.includes('PeriodoCliente'), false);
    assertEquals(/minItems|maxItems|minLength|minimum|maximum/.test(serialized), false);
  }
});

Deno.test('suite fixtures: bolhas e prompt 2.2 sem ver arquivo', () => {
  const bolhas = formatarBolhasResposta('Um.\n\nDois.\n\nTrês.\n\nQuatro.');
  assertEquals(bolhas.length, 3);
  const membro = membroDoCaso(suite.casos[0]);
  const prompt = buildSystemPrompt({
    membro,
    vocabulario: VOCABULARIO_PADRAO.clube,
    contexto: contextoDoCaso(suite.casos[0]),
    agoraBrt: suite.agora_brt,
    anexosConversa: anexosParaPrompt(anexosDoCaso(suite.casos.find((c) => c.id === 'T32')!)),
    limiteAtingido: false,
  });
  assertEquals(prompt.includes('FORMATO DA RESPOSTA'), true);
  assertEquals(prompt.includes('ler_anexo'), true);
  assertEquals(prompt.includes('ANEXOS DESTA CONVERSA'), true);
});

async function rodarCasoComLlm(caso: SuiteCase): Promise<{
  calls: ToolCallObservada[];
  results: ToolResultObservado[];
  texto: string;
}> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) throw new Error('OPENAI_API_KEY ausente');

  const membro = membroDoCaso(caso);
  const contexto = contextoDoCaso(caso);
  const anexos = anexosDoCaso(caso);
  const vocabulario =
    membro.tipo === 'clube' ? VOCABULARIO_PADRAO.clube : VOCABULARIO_PADRAO.neutro;
  const systemPrompt = buildSystemPrompt({
    membro,
    vocabulario,
    contexto,
    agoraBrt: suite.agora_brt,
    anexosConversa: anexosParaPrompt(anexos),
    limiteAtingido: Boolean(caso.contexto.limite_turno_atingido),
  });

  const historico: { tipo: 'user' | 'tool_call' | 'tool_result' | 'bud'; [key: string]: unknown }[] =
    [{ tipo: 'user', texto: caso.entrada }];
  const calls: ToolCallObservada[] = [];
  const results: ToolResultObservado[] = [];
  let textoFinal = '';
  const filaRespostas = [...caso.respostas_de_tool];

  for (let rodada = 1; rodada <= 4; rodada += 1) {
    // Arquivo não vai ao modelo do chat (2.2).
    const messages = buildMessages(systemPrompt, historico as never, []);
    const tools = toOpenAiTools(membro.trilha, membro.papel);
    const payload = buildCompletionPayload({
      messages,
      tools,
      toolChoice: caso.contexto.limite_turno_atingido ? 'none' : 'auto',
      userId: membro.membro_id,
    });

    const response = await fetch(OPENAI_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...payload, stream: true }),
    });
    if (!response.ok || !response.body) {
      throw new Error(`OpenAI ${response.status}: ${await response.text()}`);
    }

    const result = await consumeCompletionStream(response.body, { onTextDelta: () => undefined });
    if (result.text.trim()) {
      textoFinal = formatarBolhasResposta(result.text.trim()).join('\n\n');
      historico.push({ tipo: 'bud', texto: textoFinal });
    }

    if (result.toolCalls.length === 0) break;

    for (const call of result.toolCalls) {
      const args = (parseToolArguments(call.arguments) ?? {}) as Record<string, unknown>;
      calls.push({ tool: call.name, args, id: call.id });
      historico.push({ tipo: 'tool_call', id: call.id, nome: call.name, argumentos: args });

      const fixture = escolherFixture(filaRespostas, call.name, args);
      const base = fixture?.resposta ?? {
        ok: false,
        erro: {
          codigo: 'PARAMETRO_INVALIDO',
          mensagem_usuario: 'Fixture ausente na suíte.',
          sugestao: null,
        },
      };
      const resposta = aplicarEnvelope(base, call.id);
      if (fixture) {
        const index = filaRespostas.indexOf(fixture);
        if (index >= 0) filaRespostas.splice(index, 1);
      }
      results.push({ id: call.id, tool: call.name, resultado: resposta });
      historico.push({ tipo: 'tool_result', id: call.id, resultado: resposta });
    }
  }

  return { calls, results, texto: textoFinal };
}

const apiKey = Deno.env.get('OPENAI_API_KEY');

if (apiKey) {
  for (const caso of suite.casos) {
    Deno.test({
      name: `suite LLM ${caso.id}: ${caso.titulo}`,
      sanitizeResources: false,
      sanitizeOps: false,
      async fn() {
        const { calls, results, texto } = await rodarCasoComLlm(caso);
        const falhas = avaliarCaso(caso.criterio_de_passagem, calls, texto, results);
        assertEquals(falhas, [], `${caso.id} falhou: ${falhas.join(' | ')}`);
      },
    });
  }
} else {
  Deno.test('suite LLM: OPENAI_API_KEY ausente (casos LLM pulados)', () => {
    assertEquals(Boolean(apiKey), false);
  });
}
