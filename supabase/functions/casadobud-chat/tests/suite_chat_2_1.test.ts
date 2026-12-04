/**
 * Suíte chat 2.1 · 30 casos.
 *
 * Comando (como na Spec):
 *   deno test --allow-read --allow-env --allow-net supabase/functions/casadobud-chat/tests/suite_chat_2_1.test.ts
 *
 * Sem OPENAI_API_KEY: valida fixtures, prompt/catálogo e critérios estruturais.
 * Com OPENAI_API_KEY: roda os 30 casos contra gpt-4.1-2025-04-14, interceptando tools.
 */

import { assertEquals, assertExists } from 'https://deno.land/std@0.224.0/assert/mod.ts';

import {
  CATALOG_VERSAO,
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
  buildSystemPrompt,
} from '../../_shared/casadobud-tools/prompt.ts';
import type { ContextoTela, MembroAtual, Papel, Trilha } from '../../_shared/casadobud-tools/types.ts';
import {
  avaliarCaso,
  type Criterio,
  type ToolCallObservada,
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
    anexos: unknown[];
    limite_turno_atingido?: boolean;
  };
  entrada: string;
  tools_esperadas: { tool: string; args?: Record<string, unknown> }[];
  respostas_de_tool: { tool: string; resposta: unknown }[];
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
  };
  casos: SuiteCase[];
}

const suite = JSON.parse(
  await Deno.readTextFile(new URL('./fixtures/suite_chat_2_1.json', import.meta.url)),
) as SuiteFile;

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
    roster:
      caso.trilha === 'clube'
        ? suite.contexto_fixo.roster_clube
        : [],
    checkins: suite.contexto_fixo.modelos_checkin.map((modelo) => ({
      modelo_id: modelo.id,
      nome: modelo.nome,
      itens: modelo.itens,
    })),
  };
}

Deno.test('suite fixtures: 30 casos e versões 2.1', () => {
  assertEquals(suite.casos.length, 30);
  assertEquals(suite.versao_prompt, '2.1.0');
  assertEquals(PROMPT_VERSAO, '2.1.0');
  assertEquals(CATALOG_VERSAO, '2.1');
  assertEquals(OPENAI_MODEL, 'gpt-4.1-2025-04-14');
});

Deno.test('suite fixtures: schemas OpenAI strict para clube', () => {
  const tools = toOpenAiTools('clube', 'psicologo');
  assertEquals(tools.length, 17);
  for (const tool of tools) {
    assertEquals(tool.function.strict, true);
  }
});

async function rodarCasoComLlm(caso: SuiteCase): Promise<{
  calls: ToolCallObservada[];
  texto: string;
}> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) throw new Error('OPENAI_API_KEY ausente');

  const membro = membroDoCaso(caso);
  const contexto = contextoDoCaso(caso);
  const vocabulario =
    membro.tipo === 'clube' ? VOCABULARIO_PADRAO.clube : VOCABULARIO_PADRAO.neutro;
  const systemPrompt = buildSystemPrompt({
    membro,
    vocabulario,
    contexto,
    agoraBrt: suite.agora_brt,
    temAnexos: (caso.contexto.anexos?.length ?? 0) > 0,
    limiteAtingido: Boolean(caso.contexto.limite_turno_atingido),
  });

  const historico: { tipo: 'user' | 'tool_call' | 'tool_result' | 'bud'; [key: string]: unknown }[] =
    [{ tipo: 'user', texto: caso.entrada }];
  const calls: ToolCallObservada[] = [];
  let textoFinal = '';
  const filaRespostas = [...caso.respostas_de_tool];

  for (let rodada = 1; rodada <= 4; rodada += 1) {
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
      textoFinal = result.text.trim();
      historico.push({ tipo: 'bud', texto: textoFinal });
    }

    if (result.toolCalls.length === 0) break;

    for (const call of result.toolCalls) {
      const args = (parseToolArguments(call.arguments) ?? {}) as Record<string, unknown>;
      calls.push({ tool: call.name, args });
      historico.push({ tipo: 'tool_call', id: call.id, nome: call.name, argumentos: args });

      const fixture = filaRespostas.find((item) => item.tool === call.name);
      const resposta = fixture?.resposta ?? {
        ok: false,
        erro: {
          codigo: 'PARAMETRO_INVALIDO',
          mensagem_usuario: 'Fixture ausente na suíte.',
          sugestao: null,
        },
      };
      if (fixture) {
        const index = filaRespostas.indexOf(fixture);
        if (index >= 0) filaRespostas.splice(index, 1);
      }
      historico.push({ tipo: 'tool_result', id: call.id, resultado: resposta });
    }
  }

  return { calls, texto: textoFinal };
}

const apiKey = Deno.env.get('OPENAI_API_KEY');

if (apiKey) {
  for (const caso of suite.casos) {
    Deno.test({
      name: `suite LLM ${caso.id}: ${caso.titulo}`,
      sanitizeResources: false,
      sanitizeOps: false,
      async fn() {
        const { calls, texto } = await rodarCasoComLlm(caso);
        const falhas = avaliarCaso(caso.criterio_de_passagem, calls, texto);
        assertEquals(falhas, [], `${caso.id} falhou: ${falhas.join(' | ')}`);
      },
    });
  }
} else {
  Deno.test('suite LLM: OPENAI_API_KEY ausente (casos LLM pulados)', () => {
    assertEquals(Boolean(apiKey), false);
  });
}
