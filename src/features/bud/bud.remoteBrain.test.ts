import { createRemoteBudBrain, RemoteBudChatError } from './bud.remoteBrain';
import { buildTestContext, createBudHarness } from './bud.testUtils';

function sse(events: [string, unknown][]): Response {
  const encoder = new TextEncoder();
  const body = events
    .map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    .join('');
  return new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(': ping\n\n'));
        controller.enqueue(encoder.encode(body));
        controller.close();
      },
    }),
    { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
  );
}

const SEMAFORO_ARGS = {
  preset_id: 'semaforo_bemestar',
  titulo: null,
  tipo: 'barras',
  metrica: 'humor',
  periodo: { tipo: 'ultimos_dias', dias: 7, inicio: null, fim: null },
  categoria: ['elenco_todo'],
  atletas: { modo: 'todos', ids: null },
  agrupamento: 'grupo',
};

function turnEnd(rodada: number, aguardandoTools: boolean) {
  return ['turno.fim', { rodada, aguardando_tools: aguardandoTools }] as [string, unknown];
}

function harnessWith(fetchImpl: typeof fetch) {
  return createBudHarness({
    createBrain: ({ store, roster }) =>
      createRemoteBudBrain({
        endpoint: 'https://example.test/functions/v1/casadobud-chat',
        getAccessToken: async () => 'jwt-do-usuario',
        fetchImpl,
        store,
        roster,
      }),
  });
}

describe('createRemoteBudBrain', () => {
  it('"Monta o semáforo de bem-estar" cria o rascunho v1 pela rota de produção', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        sse([
          ['turno.inicio', { turno_id: 't1' }],
          ['texto.delta', { t: 'Vou montar.' }],
          [
            'tool.inicio',
            {
              tool_call_id: 'call_1',
              tool: 'montar_grafico',
              rotulo_leigo: 'Montando o gráfico',
              argumentos: SEMAFORO_ARGS,
              motivo_indisponivel: null,
            },
          ],
          turnEnd(1, true),
        ]),
      )
      .mockResolvedValueOnce(
        sse([
          ['texto.delta', { t: 'Pronto, o semáforo está ' }],
          ['texto.delta', { t: 'aqui embaixo.' }],
          turnEnd(2, false),
        ]),
      );

    const harness = harnessWith(fetchImpl);
    const { result, events } = await harness.send('Monta o semáforo de bem-estar');

    expect(result.graphIds).toHaveLength(1);
    const draft = harness.store.getState().drafts[result.graphIds[0]];
    expect(draft.versions).toHaveLength(1);
    expect(draft.versions[0]).toMatchObject({ metrica: 'humor', tipo: 'barras', versao: 1 });
    expect(result.text).toBe('Vou montar.\n\nPronto, o semáforo está aqui embaixo.');
    expect(events.filter((event) => event.type === 'text_delta').length).toBeGreaterThan(2);

    const [, firstInit] = fetchImpl.mock.calls[0];
    const first = JSON.parse(String(firstInit?.body));
    expect(first).toMatchObject({
      acao: 'turno',
      rodada: 1,
      mensagem: 'Monta o semáforo de bem-estar',
    });
    expect(first.contexto_tela.roster.length).toBeGreaterThan(0);
    expect(new Headers(firstInit?.headers).get('Authorization')).toBe('Bearer jwt-do-usuario');

    const second = JSON.parse(String(fetchImpl.mock.calls[1][1]?.body));
    expect(second.rodada).toBe(2);
    expect(second.cliente_turno_id).toBe(first.cliente_turno_id);
    expect(first.conversa_id).toEqual(expect.any(String));
    expect(second.conversa_id).toBe(first.conversa_id);
    const toolResult = second.historico.find(
      (item: { tipo: string }) => item.tipo === 'tool_result',
    );
    expect(toolResult.id).toBe('call_1');
    expect(toolResult.resultado.ok).toBe(true);
    expect(toolResult.resultado.dados.series.length).toBeGreaterThan(0);
  });

  it('ferramenta indisponível volta ao modelo com código humano, sem quebrar o turno', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        sse([
          [
            'tool.inicio',
            {
              tool_call_id: 'call_9',
              tool: 'obter_alertas',
              rotulo_leigo: 'Buscando os alertas',
              argumentos: {},
              motivo_indisponivel: 'integracao_pendente',
            },
          ],
          turnEnd(1, true),
        ]),
      )
      .mockResolvedValueOnce(
        sse([
          ['texto.delta', { t: 'Isso fica disponível quando o app estiver conectado.' }],
          turnEnd(2, false),
        ]),
      );

    const harness = harnessWith(fetchImpl);
    const { result, toolNames } = await harness.send('Quem precisa de mim hoje?');

    expect(toolNames).toEqual(['ferramenta_indisponivel']);
    expect(result.text).toContain('quando o app estiver conectado');
    const second = JSON.parse(String(fetchImpl.mock.calls[1][1]?.body));
    expect(second.historico.find((item: { tipo: string }) => item.tipo === 'tool_call').nome).toBe(
      'obter_alertas',
    );
  });

  it('recusa por explicar_recusa entrega as alternativas para a UI', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        sse([
          [
            'tool.inicio',
            {
              tool_call_id: 'call_r',
              tool: 'explicar_recusa',
              rotulo_leigo: 'Conferindo as regras',
              argumentos: {
                pedido: 'dispara pesquisa para o Rafael',
                regra_violada: 'acao_fora_das_tools',
              },
              motivo_indisponivel: null,
            },
          ],
          turnEnd(1, true),
        ]),
      )
      .mockResolvedValueOnce(
        sse([['texto.delta', { t: 'Essa ação não existe por aqui.' }], turnEnd(2, false)]),
      );

    const harness = harnessWith(fetchImpl);
    const { result } = await harness.send('dispara pesquisa para o Rafael', buildTestContext());

    expect(result.alternatives.length).toBeGreaterThan(0);
    expect(result.text).toBe('Essa ação não existe por aqui.');
  });

  it('evento de erro do servidor vira RemoteBudChatError com texto para o usuário', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        sse([
          [
            'erro',
            { codigo: 'LLM_INDISPONIVEL', mensagem_usuario: 'Tenta de novo daqui a pouco.' },
          ],
        ]),
      );
    const harness = harnessWith(fetchImpl);

    await expect(harness.send('oi')).rejects.toMatchObject({
      name: 'RemoteBudChatError',
      code: 'LLM_INDISPONIVEL',
      userMessage: 'Tenta de novo daqui a pouco.',
    });
  });

  it('sem sessão não chama o servidor', async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const harness = createBudHarness({
      createBrain: ({ store, roster }) =>
        createRemoteBudBrain({
          endpoint: 'https://example.test',
          getAccessToken: async () => null,
          fetchImpl,
          store,
          roster,
        }),
    });

    await expect(harness.send('oi')).rejects.toBeInstanceOf(RemoteBudChatError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('stream que termina sem turno.fim é tratado como falha', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(sse([['texto.delta', { t: 'meio' }]]));
    const harness = harnessWith(fetchImpl);

    await expect(harness.send('oi')).rejects.toMatchObject({ code: 'STREAM_INTERROMPIDO' });
  });
});
