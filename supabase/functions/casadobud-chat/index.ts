import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

import {
  ACOES_CLINICAS,
  CATALOG_VERSAO,
  TOOLS_LEITURA_ANALISE,
  TOOLS_SERVIDOR,
  erroEstruturado,
  findCatalogTool,
  motivoIndisponivel,
  toOpenAiTools,
} from '../_shared/casadobud-tools/catalog.ts';
import {
  carregarAnexoExtracoes,
  persistirAnexoExtracao,
} from '../_shared/casadobud-tools/anexoCache.ts';
import {
  executarToolServidor,
  type AnexoExtracaoCache,
  type TurnToolContext,
} from '../_shared/casadobud-tools/execute.ts';
import {
  OPENAI_CHAT_URL,
  OPENAI_MODEL,
  buildCompletionPayload,
  buildMessages,
  consumeCompletionStream,
  createDashFilter,
  parseToolArguments,
  type StreamedToolCall,
} from '../_shared/casadobud-tools/openai.ts';
import {
  PROMPT_VERSAO,
  VOCABULARIO_PADRAO,
  anexosParaPrompt,
  buildSystemPrompt,
  formatarBolhasResposta,
  type Vocabulario,
} from '../_shared/casadobud-tools/prompt.ts';
import {
  MAX_ACOES_CLINICAS_TURNO,
  MAX_PARALELAS_LEITURA,
  TEMPO_TURNO_S,
  calcularCustoUsd,
  coletarToolCallsAuditaveis,
  contarAcoesClinicasDoTurno,
  limiteDoTurnoAtingido,
  parseChatRequest,
} from '../_shared/casadobud-tools/request.ts';
import type {
  ChatRequestBody,
  ErroToolEstruturado,
  MembroAtual,
  Papel,
  TipoInstituicao,
  Trilha,
} from '../_shared/casadobud-tools/types.ts';

const HEARTBEAT_MS = 10_000;

/** Cache em memória por conversa (some com o processo; DB anexo_extracao na migração 2.2). */
const ANEXO_EXTRACAO_POR_CONVERSA = new Map<string, Map<string, AnexoExtracaoCache>>();

const TURN_TIMEOUT_MS = TEMPO_TURNO_S * 1000;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, accept',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MENSAGEM_ERRO_USUARIO = 'Não consegui buscar esse dado agora';

interface ContextoRow {
  membro_id: string;
  papel: Papel;
  instituicao_id: string;
  tipo: TipoInstituicao;
  trilha: Trilha;
  grupos: string[] | null;
  membro_nome: string;
  instituicao_nome: string;
  vocabulario: Vocabulario | null;
}

interface Emitter {
  send: (event: string, data: unknown) => void;
  close: () => void;
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function formatAgoraBrt(now: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(now);
}

function cacheAnexosDaConversa(conversaId: string | null): Map<string, AnexoExtracaoCache> {
  const key = conversaId ?? '_sem_conversa';
  let cache = ANEXO_EXTRACAO_POR_CONVERSA.get(key);
  if (!cache) {
    cache = new Map();
    ANEXO_EXTRACAO_POR_CONVERSA.set(key, cache);
  }
  return cache;
}

function resolverVocabulario(contexto: ContextoRow): Vocabulario {
  const base = contexto.tipo === 'clube' ? VOCABULARIO_PADRAO.clube : VOCABULARIO_PADRAO.neutro;
  return { ...base, ...(contexto.vocabulario ?? {}) };
}

async function auditarToolCalls(
  supabase: SupabaseClient,
  turnoId: string,
  body: ChatRequestBody,
): Promise<void> {
  const calls = coletarToolCallsAuditaveis(body.historico);
  await Promise.all(
    calls.map((call) =>
      supabase.schema('casadobud').rpc('fn_chat_registrar_tool_call', {
        p_turno_id: turnoId,
        p_call_id: call.callId,
        p_tool: call.tool,
        p_args: call.argumentos ?? {},
        p_resultado: call.resultado ?? null,
        p_codigo: call.codigo,
      }),
    ),
  );
}

function registrarTurnoParams(body: ChatRequestBody) {
  return {
    p_conversa_id: body.conversa_id,
    p_cliente_turno_id: body.cliente_turno_id,
    p_mensagem: body.mensagem,
    p_modo: body.modo,
    p_prompt_versao: PROMPT_VERSAO,
    p_modelo: OPENAI_MODEL,
    p_catalog_versao: CATALOG_VERSAO,
    p_origem: body.origem,
  };
}

function aplicarLimitesDoServidor(
  calls: StreamedToolCall[],
  historico: ChatRequestBody['historico'],
  membro: MembroAtual,
  toolCtx: TurnToolContext,
): {
  call: StreamedToolCall;
  argumentos: unknown;
  erro: ErroToolEstruturado | null;
  motivo: ReturnType<typeof motivoIndisponivel>;
  resultado: Record<string, unknown> | null;
}[] {
  const clinicasJaNoTurno = contarAcoesClinicasDoTurno(historico, ACOES_CLINICAS);
  let clinicasNestaRodada = 0;
  let paralelasLeitura = 0;

  return calls.map((call) => {
    const argumentos = parseToolArguments(call.arguments);
    const motivo = motivoIndisponivel(call.name, membro.trilha, membro.papel);

    if (ACOES_CLINICAS.has(call.name)) {
      if (clinicasJaNoTurno + clinicasNestaRodada >= MAX_ACOES_CLINICAS_TURNO) {
        return {
          call,
          argumentos,
          motivo: null,
          erro: erroEstruturado(
            'ACAO_PENDENTE_EXPIRADA',
            'Já há uma ação clínica neste turno. Confirme ou cancele a primeira antes de pedir outra.',
            'Abra o quadro de confirmação da ação anterior, ou peça só uma ação por vez.',
          ).erro,
          resultado: null,
        };
      }
      clinicasNestaRodada += 1;
    }

    if (TOOLS_LEITURA_ANALISE.has(call.name)) {
      paralelasLeitura += 1;
      if (paralelasLeitura > MAX_PARALELAS_LEITURA) {
        return {
          call,
          argumentos,
          motivo: null,
          erro: erroEstruturado(
            'PARAMETRO_INVALIDO',
            'Pedidos demais de uma vez. Divida a pergunta.',
            'Peça até 5 consultas de leitura por resposta.',
          ).erro,
          resultado: null,
        };
      }
    }

    if (motivo === 'trilha_indisponivel') {
      return {
        call,
        argumentos,
        motivo,
        erro: erroEstruturado(
          'TRILHA_INDISPONIVEL',
          'Isso não faz parte do acompanhamento desta instituição.',
          null,
        ).erro,
        resultado: null,
      };
    }

    if (TOOLS_SERVIDOR.has(call.name)) {
      const resultado = executarToolServidor(call.id, call.name, argumentos, toolCtx);
      const erro =
        resultado.ok === false &&
        typeof resultado.erro === 'object' &&
        resultado.erro !== null &&
        'codigo' in (resultado.erro as object)
          ? (resultado.erro as ErroToolEstruturado)
          : null;
      return { call, argumentos, motivo: null, erro, resultado };
    }

    return { call, argumentos, motivo: null, erro: null, resultado: null };
  });
}

async function executarTurno(
  supabase: SupabaseClient,
  emitter: Emitter,
  membro: MembroAtual,
  vocabulario: Vocabulario,
  userId: string, // reserved: ler_anexo baixará o arquivo do storage do usuário
  body: ChatRequestBody,
  signal: AbortSignal,
): Promise<void> {
  void userId;
  console.info('casadobud-chat turno', {
    PROMPT_VERSAO,
    CATALOG_VERSAO,
    origem: body.origem,
    modelo: OPENAI_MODEL,
    rodada: body.rodada,
  });

  const { data: turnoId, error: turnoError } = await supabase
    .schema('casadobud')
    .rpc('fn_chat_registrar_turno', registrarTurnoParams(body));
  if (turnoError || typeof turnoId !== 'string') {
    emitter.send('erro', {
      codigo: 'ERRO_INTERNO',
      mensagem_usuario: MENSAGEM_ERRO_USUARIO,
      sugestao: 'Tente de novo em instantes.',
    });
    return;
  }

  let conversaId = body.conversa_id;
  if (!conversaId) {
    const { data: turnoRow } = await supabase
      .schema('casadobud')
      .from('chat_turno')
      .select('conversa_id')
      .eq('id', turnoId)
      .maybeSingle();
    if (turnoRow && typeof turnoRow.conversa_id === 'string') {
      conversaId = turnoRow.conversa_id;
    }
  }

  emitter.send('turno.inicio', {
    turno_id: turnoId,
    conversa_id: conversaId,
    prompt_versao: PROMPT_VERSAO,
    catalog_versao: CATALOG_VERSAO,
    origem: body.origem,
  });
  await auditarToolCalls(supabase, turnoId, body);

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    console.error('casadobud-chat: OPENAI_API_KEY ausente nos secrets da função');
    await fecharTurno(supabase, turnoId, 'erro', body.rodada, 0, 0, null);
    emitter.send('erro', {
      codigo: 'LLM_INDISPONIVEL',
      mensagem_usuario: MENSAGEM_ERRO_USUARIO,
      sugestao: 'Tente de novo em instantes.',
    });
    return;
  }

  // 2.2: o modelo do chat NÃO recebe o arquivo; só ler_anexo lê no servidor.
  // Cache em memória + casadobud.anexo_extracao (serie_id sobrevive a cold start).
  const anexoCache = cacheAnexosDaConversa(conversaId);
  if (conversaId) {
    await carregarAnexoExtracoes(supabase, conversaId, anexoCache);
  }
  const anexosPrompt = anexosParaPrompt(
    body.anexos,
    new Set(anexoCache.keys()),
    new Map(
      [...anexoCache.entries()].map(([id, extracao]) => [id, extracao.objetivo_registrado]),
    ),
  );
  const limiteAtingido = limiteDoTurnoAtingido(body.rodada, body.historico);
  const systemPrompt = buildSystemPrompt({
    membro,
    vocabulario,
    contexto: body.contexto_tela,
    agoraBrt: formatAgoraBrt(new Date()),
    anexosConversa: anexosPrompt,
    limiteAtingido,
  });
  const messages = buildMessages(systemPrompt, body.historico, []);
  const tools = toOpenAiTools(membro.trilha, membro.papel);
  const payload = buildCompletionPayload({
    messages,
    tools,
    toolChoice: limiteAtingido ? 'none' : 'auto',
    userId,
  });
  const toolCtx: TurnToolContext = {
    membro,
    contexto: body.contexto_tela,
    anexos: body.anexos,
    anexoExtracoes: anexoCache,
    dadosModo: body.contexto_tela.dados_modo,
  };

  let response: Response;
  try {
    response = await fetch(OPENAI_CHAT_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (error) {
    console.error('casadobud-chat: falha ao chamar a OpenAI', error);
    await fecharTurno(supabase, turnoId, 'erro', body.rodada, 0, 0, null);
    emitter.send('erro', {
      codigo: 'LLM_INDISPONIVEL',
      mensagem_usuario: MENSAGEM_ERRO_USUARIO,
      sugestao: 'Tente de novo em instantes.',
    });
    return;
  }

  if (!response.ok || !response.body) {
    const detalhe = await response.text();
    console.error('casadobud-chat: OpenAI respondeu', response.status, detalhe);
    await fecharTurno(supabase, turnoId, 'erro', body.rodada, 0, 0, null);
    emitter.send('erro', {
      codigo: 'LLM_INDISPONIVEL',
      mensagem_usuario: MENSAGEM_ERRO_USUARIO,
      sugestao: 'Tente de novo em instantes.',
      detalhe_status: response.status,
    });
    return;
  }

  const dashFilter = createDashFilter();
  const result = await consumeCompletionStream(response.body, {
    onTextDelta: (delta) => {
      const ready = dashFilter.push(delta);
      if (ready) emitter.send('texto.delta', { t: ready });
    },
  });
  const rest = dashFilter.flush();
  if (rest) emitter.send('texto.delta', { t: rest });

  const liberadas = aplicarLimitesDoServidor(result.toolCalls, body.historico, membro, toolCtx);
  for (const item of liberadas) {
    const tool = findCatalogTool(item.call.name);
    emitter.send('tool.inicio', {
      tool_call_id: item.call.id,
      tool: item.call.name,
      rotulo_leigo: tool?.rotuloLeigo ?? 'Conferindo as regras',
      argumentos: item.argumentos,
      motivo_indisponivel: item.motivo,
      erro: item.erro,
      resultado: item.resultado ?? (item.erro ? { ok: false, erro: item.erro } : undefined),
      execucao: tool?.execucao ?? 'cliente',
    });

    if (conversaId && item.call.name === 'ler_anexo' && item.resultado?.ok === true) {
      const anexoId =
        typeof item.argumentos === 'object' &&
        item.argumentos !== null &&
        'anexo_id' in item.argumentos &&
        typeof (item.argumentos as { anexo_id?: unknown }).anexo_id === 'string'
          ? (item.argumentos as { anexo_id: string }).anexo_id
          : null;
      const extracao = anexoId ? anexoCache.get(anexoId) : undefined;
      if (extracao) {
        await persistirAnexoExtracao(supabase, conversaId, membro.membro_id, extracao);
      }
    }
  }

  const bolhas = formatarBolhasResposta(result.text);
  const textoPersistido = bolhas.join('\n\n');
  for (let indice = 0; indice < bolhas.length; indice += 1) {
    emitter.send('bolha.nova', { indice, texto: bolhas[indice] });
  }
  if (textoPersistido) {
    await supabase.schema('casadobud').rpc('fn_chat_registrar_mensagem', {
      p_turno_id: turnoId,
      p_papel: 'assistant',
      p_conteudo: textoPersistido,
    });
    for (const [index, bolha] of bolhas.entries()) {
      emitter.send('texto.bolha', { i: index, t: bolha, n: bolhas.length });
    }
  }

  const custo = calcularCustoUsd(result.usage.tokensIn, result.usage.tokensOut);
  const aguardandoTools = result.toolCalls.length > 0;
  await fecharTurno(
    supabase,
    turnoId,
    aguardandoTools ? 'aguardando_tools' : 'concluido',
    body.rodada,
    result.usage.tokensIn,
    result.usage.tokensOut,
    result.firstTokenMs,
    custo,
  );

  emitter.send('turno.fim', {
    turno_id: turnoId,
    rodada: body.rodada,
    prompt_versao: PROMPT_VERSAO,
    catalog_versao: CATALOG_VERSAO,
    origem: body.origem,
    tokens_in: result.usage.tokensIn,
    tokens_out: result.usage.tokensOut,
    custo_usd: custo,
    tools_chamadas: result.toolCalls.length,
    aguardando_tools: aguardandoTools,
  });
}

async function fecharTurno(
  supabase: SupabaseClient,
  turnoId: string,
  estado: string,
  rodada: number,
  tokensIn: number,
  tokensOut: number,
  primeiroTokenMs: number | null,
  custo = 0,
): Promise<void> {
  await supabase.schema('casadobud').rpc('fn_chat_fechar_turno', {
    p_turno_id: turnoId,
    p_estado: estado,
    p_rodadas: rodada,
    p_tokens_in: tokensIn,
    p_tokens_out: tokensOut,
    p_custo_usd: custo,
    p_latencia_primeiro_token_ms: primeiroTokenMs,
  });
}

function streamResponse(run: (emitter: Emitter, signal: AbortSignal) => Promise<void>): Response {
  const encoder = new TextEncoder();
  const abort = new AbortController();
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const emitter: Emitter = {
        send: (event, data) => {
          if (closed) return;
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        },
        close: () => {
          if (closed) return;
          closed = true;
          clearInterval(heartbeat);
          clearTimeout(timeout);
          controller.close();
        },
      };

      heartbeat = setInterval(() => {
        if (!closed) controller.enqueue(encoder.encode(': ping\n\n'));
      }, HEARTBEAT_MS);
      timeout = setTimeout(() => abort.abort(), TURN_TIMEOUT_MS);

      run(emitter, abort.signal)
        .catch((error) => {
          console.error('casadobud-chat: erro no turno', error);
          emitter.send('erro', {
            codigo: abort.signal.aborted ? 'TIMEOUT' : 'ERRO_INTERNO',
            mensagem_usuario: MENSAGEM_ERRO_USUARIO,
            sugestao: 'Divida o pedido ou tente de novo.',
          });
        })
        .finally(() => emitter.close());
    },
    cancel() {
      closed = true;
      clearInterval(heartbeat);
      clearTimeout(timeout);
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (request.method !== 'POST') return jsonResponse(405, { codigo: 'METODO_NAO_PERMITIDO' });

  const authorization = request.headers.get('Authorization');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!authorization || !supabaseUrl || !anonKey)
    return jsonResponse(401, { codigo: 'NAO_AUTENTICADO' });

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return jsonResponse(401, { codigo: 'NAO_AUTENTICADO' });
  const userId = userData.user.id;

  const body = parseChatRequest(await request.json().catch(() => null));
  if (!body) {
    return jsonResponse(400, {
      codigo: 'PARAMETRO_INVALIDO',
      mensagem_usuario: 'Não consegui entender o pedido.',
      sugestao: 'Tente enviar de novo.',
    });
  }

  const { data: contextoRows, error: contextoError } = await supabase
    .schema('casadobud')
    .rpc('fn_chat_contexto');
  const contexto = (contextoRows as ContextoRow[] | null)?.[0];
  if (contextoError || !contexto) {
    return jsonResponse(403, {
      codigo: 'RBAC_NEGADO',
      mensagem_usuario: 'Você não tem acesso a esta instituição.',
      sugestao: null,
    });
  }

  const membro: MembroAtual = {
    membro_id: contexto.membro_id,
    papel: contexto.papel,
    instituicao_id: contexto.instituicao_id,
    tipo: contexto.tipo,
    trilha: contexto.trilha,
    grupos: contexto.grupos ?? [],
    nome: contexto.membro_nome,
    instituicao_nome: contexto.instituicao_nome,
  };
  const vocabulario = resolverVocabulario(contexto);

  if (body.acao === 'auditar') {
    const { data: turnoId } = await supabase
      .schema('casadobud')
      .rpc('fn_chat_registrar_turno', registrarTurnoParams(body));
    if (typeof turnoId === 'string') await auditarToolCalls(supabase, turnoId, body);
    return jsonResponse(200, {
      ok: true,
      prompt_versao: PROMPT_VERSAO,
      catalog_versao: CATALOG_VERSAO,
    });
  }

  return streamResponse((emitter, signal) =>
    executarTurno(supabase, emitter, membro, vocabulario, userId, body, signal),
  );
});
