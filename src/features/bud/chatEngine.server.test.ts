import {
  CATALOG_VERSAO,
  CATALOGO,
  TOOLS_REMOVIDAS_2_1,
  TOOLS_REMOVIDAS_03_12,
  motivoIndisponivel,
  toOpenAiTools,
  toolsForMembro,
} from '../../../supabase/functions/_shared/casadobud-tools/catalog.ts';
import {
  OPENAI_MODEL,
  buildMessages,
  createDashFilter,
} from '../../../supabase/functions/_shared/casadobud-tools/openai.ts';
import {
  PROMPT_VERSAO,
  buildSystemPrompt,
} from '../../../supabase/functions/_shared/casadobud-tools/prompt.ts';
import {
  coletarToolCallsAuditaveis,
  limiteDoTurnoAtingido,
  parseChatRequest,
  redigirArgumentos,
} from '../../../supabase/functions/_shared/casadobud-tools/request.ts';
import type {
  ContextoTela,
  HistoricoItem,
  MembroAtual,
} from '../../../supabase/functions/_shared/casadobud-tools/types.ts';

const CONTEXTO: ContextoTela = {
  tela: 'chat',
  participante_em_foco: null,
  grupo_ids_selecionados: [],
  rascunho_em_foco: null,
  periodo_global: { preset: '7d' },
  dados_modo: 'placeholder',
  categorias_permitidas: [
    'Sub-17: 22222222-2222-4222-8222-000000000017',
    'Elenco todo: 22222222-2222-4222-8222-000000000000',
  ],
  roster: [
    {
      id: '33333333-3333-4333-8333-000000000001',
      nome: 'Rafael M.',
      categoria: 'Sub-17',
    },
  ],
  checkins: [],
};

const MEMBRO: MembroAtual = {
  membro_id: 'm1',
  papel: 'psicologo',
  instituicao_id: 'i1',
  tipo: 'clube',
  trilha: 'clube',
  grupos: [],
  nome: 'Bruno',
  instituicao_nome: 'Clube Exemplo',
};

describe('catálogo de tools 2.1', () => {
  it('clube tem 17 tools para o psicólogo, 13 na instituição e 6 para a gestão', () => {
    expect(CATALOG_VERSAO).toBe('2.1');
    expect(toolsForMembro('clube', 'psicologo')).toHaveLength(17);
    expect(toolsForMembro('instituicao', 'psicologo')).toHaveLength(13);
    expect(toolsForMembro('clube', 'gestao')).toHaveLength(6);
    expect(toolsForMembro('instituicao', 'admin_instituicao')).toHaveLength(6);
  });

  it('remove vigilancia e renomeia listar_janelas / registrar_intervencao', () => {
    const names = CATALOGO.map((tool) => tool.name);
    TOOLS_REMOVIDAS_2_1.forEach((removed) => expect(names).not.toContain(removed));
    TOOLS_REMOVIDAS_03_12.forEach((removed) => expect(names).not.toContain(removed));
    expect(names).toContain('listar_janelas');
    expect(names).toContain('prescrever_checkin');
    expect(names).toContain('registrar_intervencao');
    expect(names).not.toContain('listar_janelas_e_eventos');
    expect(names).not.toContain('registrar_contato');
    expect(names).not.toContain('vigilancia_pos_evento');
  });

  it('o prompt 2.1.0 não menciona tools removidas e usa o dicionário novo', () => {
    expect(PROMPT_VERSAO).toBe('2.1.0');
    expect(OPENAI_MODEL).toBe('gpt-4.1-2025-04-14');
    const prompt = buildSystemPrompt({
      membro: MEMBRO,
      vocabulario: {},
      contexto: CONTEXTO,
      agoraBrt: '2026-12-04T10:00:00-03:00',
      temAnexos: false,
      limiteAtingido: false,
    });
    const tools = toOpenAiTools('clube', 'psicologo').map((tool) => tool.function.name);
    TOOLS_REMOVIDAS_2_1.forEach((removed) => expect(tools).not.toContain(removed));
    expect(prompt).toContain('semaforo_bemestar');
    expect(prompt).toContain('composto_bemestar');
    expect(prompt).toContain('registrar_intervencao');
    expect(prompt).toContain('Preparei; confirme no quadro que abriu');
    expect(prompt).not.toContain('registrar_contato');
  });

  it('ações clínicas seguem no cliente; leituras de servidor ficam pendentes até a Onda 5', () => {
    expect(motivoIndisponivel('montar_grafico', 'clube', 'psicologo')).toBeNull();
    expect(motivoIndisponivel('prescrever_checkin', 'clube', 'psicologo')).toBeNull();
    expect(motivoIndisponivel('registrar_intervencao', 'clube', 'psicologo')).toBeNull();
    expect(motivoIndisponivel('obter_alertas', 'clube', 'psicologo')).toBe('integracao_pendente');
    expect(motivoIndisponivel('obter_baseline', 'instituicao', 'psicologo')).toBe(
      'trilha_indisponivel',
    );
    expect(motivoIndisponivel('inventada', 'clube', 'psicologo')).toBe('trilha_indisponivel');
  });

  it('schemas seguem o modo strict da OpenAI com $defs locais', () => {
    toOpenAiTools('clube', 'psicologo').forEach((tool) => {
      expect(tool.function.strict).toBe(true);
      const serialized = JSON.stringify(tool.function.parameters);
      expect(serialized).not.toMatch(/minItems|maxItems|minLength|minimum|maximum/);
      if (tool.function.name !== 'explicar_recusa') {
        expect(tool.function.parameters.$defs).toBeTruthy();
      }
      expect(serialized).not.toContain('"PeriodoCliente"');
      expect(serialized).not.toContain('"$ref":"PeriodoCliente"');
    });
  });
});

describe('pedido ao servidor', () => {
  const base = {
    acao: 'turno',
    cliente_turno_id: 'turno-1',
    rodada: 1,
    mensagem: 'oi',
    contexto_tela: CONTEXTO,
    historico: [{ tipo: 'user', texto: 'oi' }],
    anexos: [],
  };

  it('aceita um pedido válido, origem e só mantém conversa_id UUID', () => {
    expect(parseChatRequest({ ...base, conversa_id: 'qualquer' })?.conversa_id).toBeNull();
    expect(
      parseChatRequest({ ...base, conversa_id: '11111111-1111-4111-8111-111111111111' })
        ?.conversa_id,
    ).toBe('11111111-1111-4111-8111-111111111111');
    expect(parseChatRequest(base)?.origem).toBe('chat');
    expect(
      parseChatRequest({
        ...base,
        origem: 'builder',
        contexto_tela: { ...CONTEXTO, tela: 'builder' },
      })?.origem,
    ).toBe('builder');
  });

  it('recusa anexo fora dos tipos permitidos', () => {
    const anexos = [
      { id: '1', nome: 'x.exe', mime: 'application/x-msdownload', storage_path: 'u/1' },
    ];
    expect(parseChatRequest({ ...base, anexos })).toBeNull();
  });

  it('limite de turno: quarta rodada passa, quinta é só texto', () => {
    expect(limiteDoTurnoAtingido(4, [])).toBe(false);
    expect(limiteDoTurnoAtingido(5, [])).toBe(true);
  });

  it('auditoria redige texto livre e só audita calls com resultado', () => {
    const historico: HistoricoItem[] = [
      { tipo: 'user', texto: 'oi' },
      { tipo: 'tool_call', id: 'c1', nome: 'montar_grafico', argumentos: { titulo: 'Segredo' } },
      { tipo: 'tool_result', id: 'c1', resultado: { ok: false, erro: { codigo: 'SEM_DADOS' } } },
      { tipo: 'tool_call', id: 'c2', nome: 'descartar', argumentos: {} },
    ];

    const calls = coletarToolCallsAuditaveis(historico);

    expect(calls).toHaveLength(1);
    expect(calls[0].codigo).toBe('SEM_DADOS');
    expect(calls[0].argumentos).toEqual({ titulo: '[redigido:7]' });
    expect(redigirArgumentos({ pedido: 'abc' })).toEqual({ pedido: '[redigido:3]' });
  });
});

describe('mensagens para a OpenAI', () => {
  it('anexos vão só na última mensagem do usuário', () => {
    const messages = buildMessages(
      'sistema',
      [
        { tipo: 'user', texto: 'antes' },
        { tipo: 'bud', texto: 'resposta' },
        { tipo: 'user', texto: 'agora' },
      ],
      [{ nome: 'foto.png', mime: 'image/png', base64: 'AAAA' }],
    );

    const users = messages.filter((message) => message.role === 'user');
    expect(typeof users[0].content).toBe('string');
    expect(Array.isArray(users[1].content)).toBe(true);
  });

  it('filtro de travessão troca o separador por vírgula', () => {
    const filter = createDashFilter();
    const output = `${filter.push('Sono — humor')}${filter.flush()}`;
    expect(output).not.toContain('—');
  });
});
