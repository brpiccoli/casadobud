import {
  CATALOGO,
  TOOLS_REMOVIDAS_03_12,
  motivoIndisponivel,
  toOpenAiTools,
  toolsForMembro,
} from '../../../supabase/functions/_shared/casadobud-tools/catalog.ts';
import {
  buildMessages,
  createDashFilter,
} from '../../../supabase/functions/_shared/casadobud-tools/openai.ts';
import { buildSystemPrompt } from '../../../supabase/functions/_shared/casadobud-tools/prompt.ts';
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
  categorias_permitidas: ['sub_15', 'sub_17', 'elenco_todo'],
  roster: [{ id: 'a1', nome: 'Rafael', categoria: 'sub_17' }],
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

describe('catálogo de tools (03/12)', () => {
  it('clube tem 18 tools para o psicólogo, 13 na instituição e 6 para a gestão', () => {
    expect(toolsForMembro('clube', 'psicologo')).toHaveLength(18);
    expect(toolsForMembro('instituicao', 'psicologo')).toHaveLength(13);
    expect(toolsForMembro('clube', 'gestao')).toHaveLength(6);
    expect(toolsForMembro('instituicao', 'admin_instituicao')).toHaveLength(6);
  });

  it('disparar_pesquisa, disparar_rastreio_opcional e registrar_evento não existem mais', () => {
    const names = CATALOGO.map((tool) => tool.name);
    TOOLS_REMOVIDAS_03_12.forEach((removed) => expect(names).not.toContain(removed));
    expect(names).toContain('prescrever_checkin');
    expect(names).toContain('registrar_contato');
  });

  it('o prompt não menciona as tools removidas como disponíveis', () => {
    const prompt = buildSystemPrompt({
      membro: MEMBRO,
      vocabulario: {},
      contexto: CONTEXTO,
      agoraBrt: '2026-12-03T10:00:00-03:00',
      temAnexos: false,
      limiteAtingido: false,
    });
    const tools = toOpenAiTools('clube', 'psicologo').map((tool) => tool.function.name);
    TOOLS_REMOVIDAS_03_12.forEach((removed) => expect(tools).not.toContain(removed));
    expect(prompt).toContain('semaforo_bemestar');
    expect(prompt).toContain('explicar_recusa');
  });

  it('ações clínicas e coletas ficam indisponíveis para o cliente, gráficos não', () => {
    expect(motivoIndisponivel('montar_grafico', 'clube', 'psicologo')).toBeNull();
    expect(motivoIndisponivel('obter_alertas', 'clube', 'psicologo')).toBe('integracao_pendente');
    expect(motivoIndisponivel('obter_baseline', 'instituicao', 'psicologo')).toBe(
      'trilha_indisponivel',
    );
    expect(motivoIndisponivel('inventada', 'clube', 'psicologo')).toBe('trilha_indisponivel');
  });

  it('schemas seguem o modo strict da OpenAI', () => {
    toOpenAiTools('clube', 'psicologo').forEach((tool) => {
      expect(tool.function.strict).toBe(true);
      expect(JSON.stringify(tool.function.parameters)).not.toMatch(/minItems|maxItems|minLength/);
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

  it('aceita um pedido válido e só mantém conversa_id UUID', () => {
    expect(parseChatRequest({ ...base, conversa_id: 'qualquer' })?.conversa_id).toBeNull();
    expect(
      parseChatRequest({ ...base, conversa_id: '11111111-1111-4111-8111-111111111111' })
        ?.conversa_id,
    ).toBe('11111111-1111-4111-8111-111111111111');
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
