import type {
  CatalogTool,
  JsonSchema,
  MotivoIndisponivel,
  OpenAiToolDefinition,
  Papel,
  Trilha,
} from './types.ts';

export const CATALOG_VERSAO = '2.0-03-12';

const COMUM: readonly Trilha[] = ['clube', 'instituicao'];
const CLUBE: readonly Trilha[] = ['clube'];
const PSICOLOGO: readonly Papel[] = ['psicologo'];
const PSICOLOGO_E_GESTAO: readonly Papel[] = ['psicologo', 'gestao', 'admin_instituicao'];

export const METRICAS_CLIENTE_POR_TRILHA: Record<Trilha, readonly string[]> = {
  clube: ['check_ins', 'sono', 'humor', 'engajamento'],
  instituicao: ['engajamento'],
};

const CATEGORIAS = ['sub_15', 'sub_17', 'elenco_todo'] as const;
const TIPOS_GRAFICO = ['linha', 'barras', 'donut', 'area', 'kpi'] as const;
const AGRUPAMENTOS = ['dia_semana', 'data', 'atleta', 'grupo'] as const;

const DEFS: JsonSchema = {
  Uuid: { type: 'string', format: 'uuid' },
  Periodo: {
    type: 'object',
    additionalProperties: false,
    required: ['preset', 'de', 'ate'],
    properties: {
      preset: { type: 'string', enum: ['7d', '30d', '90d', 'ciclo', 'custom'] },
      de: { type: ['string', 'null'], format: 'date' },
      ate: { type: ['string', 'null'], format: 'date' },
    },
  },
  NivelAlerta: { type: 'string', enum: ['vermelho', 'ambar', 'azul', 'cinza'] },
  EstadoAlerta: {
    type: 'string',
    enum: [
      'aberto',
      'notificado',
      'reconhecido',
      'escalado',
      'contato_registrado',
      'encerrado',
      'falso_positivo',
    ],
  },
};

const uuid = { $ref: '#/$defs/Uuid' };
const uuidOuNulo = { anyOf: [{ $ref: '#/$defs/Uuid' }, { type: 'null' }] };
const uuidsOuNulo = {
  anyOf: [{ type: 'array', items: { $ref: '#/$defs/Uuid' } }, { type: 'null' }],
};
const periodoOuNulo = { anyOf: [{ $ref: '#/$defs/Periodo' }, { type: 'null' }] };

function objeto(properties: Record<string, JsonSchema>, description?: string): JsonSchema {
  return {
    type: 'object',
    additionalProperties: false,
    required: Object.keys(properties),
    properties,
    ...(description ? { description } : {}),
  };
}

function raiz(properties: Record<string, JsonSchema>): JsonSchema {
  return { ...objeto(properties), $defs: DEFS };
}

const PERIODO_CLIENTE: JsonSchema = objeto(
  {
    tipo: { type: 'string', enum: ['ultimos_dias', 'intervalo'] },
    dias: { type: ['integer', 'null'], enum: [7, 30, null], description: 'Só em ultimos_dias.' },
    inicio: { type: ['string', 'null'], format: 'date', description: 'Só em intervalo.' },
    fim: { type: ['string', 'null'], format: 'date', description: 'Só em intervalo.' },
  },
  'Período da consulta. ultimos_dias com 7 ou 30; intervalo com inicio e fim.',
);

const ATLETAS_CLIENTE: JsonSchema = objeto(
  {
    modo: { type: 'string', enum: ['todos', 'selecao'] },
    ids: {
      anyOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
      description: 'Ids do elenco no contexto; obrigatório em selecao.',
    },
  },
  'Todos os participantes do recorte ou uma seleção por id.',
);

function metricaEnum(trilha: Trilha): JsonSchema {
  return { type: 'string', enum: [...METRICAS_CLIENTE_POR_TRILHA[trilha]] };
}

function camposGrafico(trilha: Trilha): Record<string, JsonSchema> {
  return {
    tipo: { type: 'string', enum: [...TIPOS_GRAFICO] },
    metrica: metricaEnum(trilha),
    periodo: PERIODO_CLIENTE,
    categoria: {
      type: 'array',
      items: { type: 'string', enum: [...CATEGORIAS] },
      description: '2 itens = comparação entre grupos. elenco_todo não combina com outras.',
    },
    atletas: ATLETAS_CLIENTE,
    agrupamento: {
      type: 'string',
      enum: [...AGRUPAMENTOS],
      description: 'Ignorado em kpi. Nunca ordene pessoas por valor.',
    },
  };
}

const EIXOS: Record<string, JsonSchema> = {
  eixo_x_rotulo: {
    type: ['string', 'null'],
    description:
      'Nome do eixo horizontal (até 40 letras), por exemplo "Dia da semana". null = o app preenche pelo agrupamento.',
  },
  eixo_y_rotulo: {
    type: ['string', 'null'],
    description:
      'Nome do eixo vertical (até 40 letras), por exemplo "Check-ins". null = o app preenche pela métrica e pela unidade.',
  },
};

const CHECKIN_PRESCRITO: JsonSchema = objeto(
  {
    modelo_id: { type: 'string', description: 'id do check-in, da lista CHECK-INS do contexto.' },
    medida: {
      type: 'string',
      description: '"composto" ou o id de um item do check-in escolhido.',
    },
    alvo_tipo: { type: 'string', enum: ['participante', 'categoria'] },
    participante_ids: {
      anyOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
      description: 'Ids do elenco; obrigatório em alvo_tipo participante.',
    },
    categoria: {
      type: ['string', 'null'],
      enum: ['Sub-17', 'Sub-20', null],
      description: 'Obrigatório em alvo_tipo categoria.',
    },
    janela: { type: 'string', enum: ['prescricao', '7d', '30d'] },
  },
  'Fonte "Check-in prescrito": o check-in pelo nome, o item ou o composto, e para quem.',
);

function camposFonte(trilha: Trilha): Record<string, JsonSchema> {
  if (trilha !== 'clube') return {};
  return {
    fonte: {
      type: 'string',
      enum: ['metrica', 'checkin_prescrito'],
      description:
        'metrica = séries do companion. checkin_prescrito = evolução de um check-in prescrito (use o campo checkin; só linha, barras ou área).',
    },
    checkin: { anyOf: [CHECKIN_PRESCRITO, { type: 'null' }] },
  };
}

function camposMudanca(trilha: Trilha): Record<string, JsonSchema> {
  const campos = { ...camposGrafico(trilha), ...camposFonte(trilha) };
  const anulaveis = Object.fromEntries(
    Object.entries(campos).map(([chave, schema]) => [
      chave,
      chave === 'checkin' ? schema : { anyOf: [schema, { type: 'null' }] },
    ]),
  );
  return {
    titulo: { type: ['string', 'null'] },
    ...anulaveis,
    ...EIXOS,
  };
}

const RASCUNHO_ID: JsonSchema = {
  type: 'string',
  description: 'rascunho_id devolvido por montar_grafico, ou o rascunho em foco do contexto.',
};

export const CATALOGO: readonly CatalogTool[] = [
  {
    name: 'listar_participantes',
    numero: 1,
    descricao:
      'Participantes dos grupos do profissional, com vínculo, últimas datas e alertas abertos. Use para resolver um nome ou montar listas operacionais.',
    rotuloLeigo: 'Buscando as pessoas do grupo',
    trilhas: COMUM,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () =>
      raiz({
        grupo_ids: uuidsOuNulo,
        busca: { type: ['string', 'null'] },
        status_vinculo: { type: ['string', 'null'], enum: ['ativo', 'convidado', 'todos', null] },
        com_alerta_aberto: { type: ['boolean', 'null'] },
        inativos_ha_dias: { type: ['integer', 'null'] },
        cursor: { type: ['string', 'null'] },
      }),
  },
  {
    name: 'listar_janelas_e_eventos',
    numero: 2,
    descricao:
      'Linha do tempo de coletas: janelas, eventos e respostas da pesquisa de saúde. Sem escores na saída.',
    rotuloLeigo: 'Buscando as coletas',
    trilhas: COMUM,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: (trilha) =>
      raiz({
        participante_id: uuidOuNulo,
        grupo_ids: uuidsOuNulo,
        tipos: {
          anyOf: [
            {
              type: 'array',
              items: {
                type: 'string',
                enum:
                  trilha === 'clube'
                    ? ['janela_smhat2', 'evento', 'rastreio_opcional']
                    : ['pesquisa_saude'],
              },
            },
            { type: 'null' },
          ],
        },
        periodo: periodoOuNulo,
        estado: {
          type: ['string', 'null'],
          enum: ['agendada', 'pendente', 'em_andamento', 'concluida', 'vencida', null],
        },
      }),
  },
  {
    name: 'obter_serie',
    numero: 3,
    descricao:
      'Única porta para séries do companion. Chame antes de afirmar qualquer número. Devolve pontos por rótulo e o resumo.',
    rotuloLeigo: 'Buscando no companion',
    trilhas: COMUM,
    papeis: PSICOLOGO_E_GESTAO,
    execucao: 'cliente',
    parameters: (trilha) => {
      const { tipo: _tipo, ...consulta } = camposGrafico(trilha);
      return raiz(consulta);
    },
  },
  {
    name: 'obter_escores_janela',
    numero: 4,
    descricao: 'Resultado individual de uma coleta. Item 9 nunca aparece como valor.',
    rotuloLeigo: 'Buscando o resultado da coleta',
    trilhas: COMUM,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: (trilha) =>
      raiz({
        participante_id: uuid,
        janela_id: uuidOuNulo,
        origem: {
          type: 'string',
          enum: trilha === 'clube' ? ['smhat2', 'rastreio_opcional'] : ['pesquisa_saude'],
        },
      }),
  },
  {
    name: 'obter_alertas',
    numero: 5,
    descricao: 'Fila de alertas, ordenada do vermelho ao cinza. Use em "quem precisa de mim hoje".',
    rotuloLeigo: 'Buscando os alertas',
    trilhas: COMUM,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () =>
      raiz({
        niveis: {
          anyOf: [{ type: 'array', items: { $ref: '#/$defs/NivelAlerta' } }, { type: 'null' }],
        },
        estados: {
          anyOf: [{ type: 'array', items: { $ref: '#/$defs/EstadoAlerta' } }, { type: 'null' }],
        },
        grupo_ids: uuidsOuNulo,
        participante_id: uuidOuNulo,
        periodo: periodoOuNulo,
      }),
  },
  {
    name: 'obter_baseline',
    numero: 6,
    descricao:
      'Linha de base do check-in de uma pessoa (média e desvio móveis) e z atual por item.',
    rotuloLeigo: 'Calculando a linha de base',
    trilhas: CLUBE,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () =>
      raiz({ participante_id: uuid, data_ref: { type: ['string', 'null'], format: 'date' } }),
  },
  {
    name: 'comparar_janelas',
    numero: 7,
    descricao: 'Antes e depois entre duas coletas ou dois períodos, em grupo ou individual.',
    rotuloLeigo: 'Comparando as coletas',
    trilhas: COMUM,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () => {
      const janela = {
        anyOf: [{ $ref: '#/$defs/Uuid' }, { $ref: '#/$defs/Periodo' }, { type: 'null' }],
      };
      return raiz({
        escopo: { type: 'string', enum: ['grupo', 'participante'] },
        participante_id: uuidOuNulo,
        grupo_ids: uuidsOuNulo,
        janela_a: janela,
        janela_b: janela,
      });
    },
  },
  {
    name: 'tendencia',
    numero: 8,
    descricao: 'Dias consecutivos abaixo da própria base e z atual de uma pessoa.',
    rotuloLeigo: 'Olhando a tendência',
    trilhas: CLUBE,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () =>
      raiz({
        participante_id: uuid,
        item: { type: 'string', enum: ['composto', 'sono', 'fadiga', 'dor', 'estresse', 'humor'] },
      }),
  },
  {
    name: 'correlacionar',
    numero: 9,
    descricao:
      'Relação entre duas métricas do check-in de uma pessoa (defasagem de 0 ou 1 dia). Vale também para métricas vindas de anexos lidos no turno. Sempre traga n, período e o aviso "correlação não é causa".',
    rotuloLeigo: 'Cruzando as métricas',
    trilhas: CLUBE,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () => {
      const itens = [
        'item_bemestar:sono',
        'item_bemestar:fadiga',
        'item_bemestar:dor',
        'item_bemestar:estresse',
        'item_bemestar:humor',
        'composto_bemestar',
      ];
      return raiz({
        participante_id: uuid,
        x: { type: 'string', enum: [...itens, 'carga_agenda'] },
        y: { type: 'string', enum: itens },
        lag_dias: { type: 'integer', enum: [0, 1] },
        periodo: { $ref: '#/$defs/Periodo' },
      });
    },
  },
  {
    name: 'vigilancia_pos_evento',
    numero: 10,
    descricao: 'Painel dos 60 dias após um evento: bem-estar, pesquisa do gatilho e alertas.',
    rotuloLeigo: 'Montando a vigilância pós-evento',
    trilhas: CLUBE,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () => raiz({ participante_id: uuid, evento_id: uuid }),
  },
  {
    name: 'resumo_grupo',
    numero: 11,
    descricao: 'Retrato agregado do grupo na última coleta. Nunca média de escore clínico.',
    rotuloLeigo: 'Resumindo o grupo',
    trilhas: COMUM,
    papeis: PSICOLOGO,
    execucao: 'integracao_pendente',
    parameters: () =>
      raiz({ grupo_ids: uuidsOuNulo, janela_id: uuidOuNulo, periodo: periodoOuNulo }),
  },
  {
    name: 'montar_grafico',
    numero: 12,
    descricao:
      'Cria o rascunho v1 de um gráfico, que aparece inline na conversa com "Abrir nos Gráficos". Preencha um preset_id quando houver um que sirva. Nunca desenhe: só preencha o recorte.',
    rotuloLeigo: 'Montando o gráfico',
    trilhas: COMUM,
    papeis: PSICOLOGO_E_GESTAO,
    execucao: 'cliente',
    parameters: (trilha) =>
      raiz({
        preset_id: { type: ['string', 'null'] },
        titulo: { type: ['string', 'null'], description: 'Sem travessão ou hífen como separador.' },
        ...camposGrafico(trilha),
        ...EIXOS,
        ...camposFonte(trilha),
      }),
  },
  {
    name: 'ajustar_grafico',
    numero: 13,
    descricao:
      'Cria a próxima versão do rascunho em foco ("vira barras", "só o Sub-17", "últimos 30 dias"). A versão anterior é preservada. Mande em mudancas só o que muda; o resto vai null.',
    rotuloLeigo: 'Ajustando o gráfico',
    trilhas: COMUM,
    papeis: PSICOLOGO_E_GESTAO,
    execucao: 'cliente',
    parameters: (trilha) =>
      raiz({
        rascunho_id: RASCUNHO_ID,
        versao_base: { type: ['integer', 'null'] },
        mudancas: objeto(camposMudanca(trilha)),
        pedido_texto: { type: ['string', 'null'] },
      }),
  },
  {
    name: 'salvar_no_dashboard',
    numero: 14,
    descricao: 'Publica o rascunho como card do dashboard. Só com pedido explícito de salvar.',
    rotuloLeigo: 'Salvando no dashboard',
    trilhas: COMUM,
    papeis: PSICOLOGO_E_GESTAO,
    execucao: 'cliente',
    parameters: () =>
      raiz({
        rascunho_id: RASCUNHO_ID,
        versao: { type: ['integer', 'null'] },
        titulo: { type: ['string', 'null'] },
      }),
  },
  {
    name: 'descartar',
    numero: 15,
    descricao: 'Descarta o rascunho. As versões ficam guardadas para auditoria.',
    rotuloLeigo: 'Descartando o rascunho',
    trilhas: COMUM,
    papeis: PSICOLOGO_E_GESTAO,
    execucao: 'cliente',
    parameters: () => raiz({ rascunho_id: RASCUNHO_ID }),
  },
  {
    name: 'prescrever_checkin',
    numero: 18,
    descricao:
      'Prepara a prescrição de um check-in (itens fixos: sono, fadiga, dor, estresse, humor, de 1 a 7). Ação clínica: abre uma confirmação na tela, nunca executa sozinha.',
    rotuloLeigo: 'Preparando o check-in',
    trilhas: CLUBE,
    papeis: PSICOLOGO,
    execucao: 'acao_clinica_pendente',
    parameters: () =>
      raiz({
        alvo: { type: 'string', enum: ['participante', 'grupo'] },
        id: uuid,
        cadencia: { type: 'string', enum: ['diario', '3x_semana', 'semanal'] },
        semanas: { type: 'integer', enum: [2, 4, 8] },
        contexto: { type: 'string', enum: ['pos_lesao', 'viagem', 'pre_competicao', 'outro'] },
        contexto_outro: { type: ['string', 'null'] },
      }),
  },
  {
    name: 'registrar_contato',
    numero: 19,
    descricao:
      'Prepara o registro de intervenção em um alerta (o mesmo fluxo do botão "Registrar intervenção" da ficha do atleta e da fila de alertas) e a mudança de estado. Ação clínica: abre uma confirmação na tela, nunca executa sozinha.',
    rotuloLeigo: 'Preparando o registro da intervenção',
    trilhas: COMUM,
    papeis: PSICOLOGO,
    execucao: 'acao_clinica_pendente',
    parameters: () =>
      raiz({
        alerta_id: uuid,
        estado: {
          type: 'string',
          enum: ['reconhecido', 'contato_registrado', 'encerrado', 'falso_positivo'],
        },
        canal: {
          type: ['string', 'null'],
          enum: ['presencial', 'telefone', 'mensagem', 'nao_conseguiu', null],
        },
        nota: { type: ['string', 'null'] },
      }),
  },
  {
    name: 'explicar_recusa',
    numero: 21,
    descricao:
      'Transforma um pedido proibido, fora das ferramentas ou fora da trilha em explicação curta com alternativas clicáveis. Use também para pesquisa por gatilho, rastreio opcional e registro de evento, que não existem nesta versão.',
    rotuloLeigo: 'Conferindo as regras',
    trilhas: COMUM,
    papeis: PSICOLOGO_E_GESTAO,
    execucao: 'cliente',
    parameters: () =>
      raiz({
        pedido: { type: 'string' },
        regra_violada: {
          type: 'string',
          enum: [
            'ranking',
            'media_escore_clinico',
            'item9',
            'conteudo_conversa',
            'fora_rbac',
            'fora_dicionario',
            'fora_trilha',
            'diagnostico',
            'acao_fora_das_tools',
            'decisao_selecao',
          ],
        },
      }),
  },
];

export const TOOLS_REMOVIDAS_03_12: readonly string[] = [
  'disparar_pesquisa',
  'disparar_rastreio_opcional',
  'registrar_evento',
];

const POR_NOME = new Map(CATALOGO.map((tool) => [tool.name, tool]));

export function findCatalogTool(name: string): CatalogTool | undefined {
  return POR_NOME.get(name);
}

export function toolsForMembro(trilha: Trilha, papel: Papel): CatalogTool[] {
  return CATALOGO.filter((tool) => tool.trilhas.includes(trilha) && tool.papeis.includes(papel));
}

export function motivoIndisponivel(
  name: string,
  trilha: Trilha,
  papel: Papel,
): MotivoIndisponivel | null {
  const tool = findCatalogTool(name);
  if (!tool) return 'trilha_indisponivel';
  if (!tool.trilhas.includes(trilha) || !tool.papeis.includes(papel)) return 'trilha_indisponivel';
  if (tool.execucao !== 'cliente') return 'integracao_pendente';
  return null;
}

const KEYWORDS_NAO_SUPORTADAS = new Set(['minLength', 'maxLength', 'minItems', 'maxItems']);

export function sanitizeSchemaForOpenAi(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(sanitizeSchemaForOpenAi);
  if (schema === null || typeof schema !== 'object') return schema;
  return Object.fromEntries(
    Object.entries(schema as Record<string, unknown>)
      .filter(([key]) => !KEYWORDS_NAO_SUPORTADAS.has(key))
      .map(([key, value]) => [key, sanitizeSchemaForOpenAi(value)]),
  );
}

export function toOpenAiTools(trilha: Trilha, papel: Papel): OpenAiToolDefinition[] {
  return toolsForMembro(trilha, papel).map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.descricao,
      strict: true,
      parameters: sanitizeSchemaForOpenAi(tool.parameters(trilha)) as JsonSchema,
    },
  }));
}
