import catalogJson from './catalogo_2_2.json' with { type: 'json' };
import catalogMetaJson from './catalogo_2_2_meta.json' with { type: 'json' };

import type {
  CatalogTool,
  ExecucaoTool,
  JsonSchema,
  MotivoIndisponivel,
  OpenAiToolDefinition,
  Papel,
  Trilha,
} from './types.ts';

export const CATALOG_VERSAO = '2.2';

export const TOOLS_REMOVIDAS_2_1: readonly string[] = [
  'disparar_pesquisa',
  'disparar_rastreio_opcional',
  'registrar_evento',
  'vigilancia_pos_evento',
  'listar_janelas_e_eventos',
  'registrar_contato',
];

/** Mantido para testes do lote 03/12. */
export const TOOLS_REMOVIDAS_03_12: readonly string[] = [
  'disparar_pesquisa',
  'disparar_rastreio_opcional',
  'registrar_evento',
];

export const TOOLS_NOVAS_2_2: readonly string[] = [
  'ler_anexo',
  'resumir_participante',
  'montar_resumo',
];

type CatalogFunctionEntry = {
  type: 'function';
  function: {
    name: string;
    description: string;
    strict: true;
    parameters: JsonSchema;
  };
};

type CatalogMetaTool = {
  name: string;
  rotulo_leigo: string;
  trilhas: Trilha[];
  papeis: Papel[];
  execucao: 'cliente' | 'servidor' | 'acao_clinica';
};

type CatalogMetaFile = {
  catalog_versao: string;
  enums_runtime: {
    metrica: Record<Trilha, string[]>;
    instrumento: Record<Trilha, string[]>;
    item: Record<Trilha, string[]>;
    agrupamento: Record<Trilha, string[]>;
    fonte?: Record<Trilha, string[]>;
  };
  dicionario_metricas: Record<Trilha, Record<string, string>>;
  tools: CatalogMetaTool[];
};

const CATALOG_ENTRIES = catalogJson as CatalogFunctionEntry[];
const CATALOG_META = catalogMetaJson as CatalogMetaFile;

export const METRICAS_CLIENTE_POR_TRILHA: Record<Trilha, readonly string[]> =
  CATALOG_META.enums_runtime.metrica;

export const METRICAS_DESCRICAO_POR_TRILHA: Record<Trilha, Record<string, string>> =
  CATALOG_META.dicionario_metricas;

const META_POR_NOME = new Map(CATALOG_META.tools.map((tool) => [tool.name, tool]));

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function mapExecucao(execucao: CatalogMetaTool['execucao']): ExecucaoTool {
  if (execucao === 'acao_clinica') return 'acao_clinica';
  if (execucao === 'servidor') return 'servidor';
  return 'cliente';
}

function setEnumAtPath(node: unknown, path: string[], values: readonly (string | null)[]): void {
  if (path.length === 0 || node === null || typeof node !== 'object') return;
  const [head, ...rest] = path;
  if (Array.isArray(node)) {
    for (const item of node) setEnumAtPath(item, path, values);
    return;
  }
  const record = node as Record<string, unknown>;
  if (rest.length === 0) {
    if (head in record && isRecord(record[head])) {
      const target = record[head] as Record<string, unknown>;
      if ('enum' in target) target.enum = [...values];
      if (Array.isArray(target.anyOf)) {
        for (const option of target.anyOf) {
          if (isRecord(option) && 'enum' in option) option.enum = [...values];
        }
      }
    }
    return;
  }
  if (head in record) setEnumAtPath(record[head], rest, values);
  if (Array.isArray(record.anyOf)) {
    for (const option of record.anyOf) setEnumAtPath(option, path, values);
  }
  if (isRecord(record.properties)) setEnumAtPath(record.properties, path, values);
  if (isRecord(record.items)) setEnumAtPath(record.items, path, values);
  if (isRecord(record.$defs)) {
    for (const def of Object.values(record.$defs)) setEnumAtPath(def, path, values);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parametersForTrilha(base: JsonSchema, trilha: Trilha): JsonSchema {
  const parameters = deepClone(base);
  const enums = CATALOG_META.enums_runtime;
  const metrica = enums.metrica[trilha];
  const instrumento =
    trilha === 'instituicao' ? ([null] as const) : ([...enums.instrumento.clube, null] as const);
  const item = trilha === 'instituicao' ? ([null] as const) : ([...enums.item.clube, null] as const);
  const agrupamento = enums.agrupamento[trilha];
  const fonte = enums.fonte?.[trilha];

  setEnumAtPath(parameters, ['metrica'], metrica);
  setEnumAtPath(parameters, ['instrumento'], [...instrumento]);
  setEnumAtPath(parameters, ['item'], [...item]);
  setEnumAtPath(parameters, ['agrupamento'], agrupamento);
  setEnumAtPath(parameters, ['mudancas', 'properties', 'metrica'], metrica);
  setEnumAtPath(parameters, ['mudancas', 'properties', 'instrumento'], [...instrumento]);
  setEnumAtPath(parameters, ['mudancas', 'properties', 'item'], [...item]);
  setEnumAtPath(parameters, ['mudancas', 'properties', 'agrupamento'], agrupamento);
  if (fonte) {
    setEnumAtPath(parameters, ['fonte'], fonte);
    setEnumAtPath(parameters, ['mudancas', 'properties', 'fonte'], fonte);
  }

  return parameters;
}

function buildCatalog(): CatalogTool[] {
  return CATALOG_ENTRIES.map((entry, index) => {
    const meta = META_POR_NOME.get(entry.function.name);
    if (!meta) {
      throw new Error(`Meta ausente para tool ${entry.function.name}`);
    }
    return {
      name: entry.function.name,
      numero: index + 1,
      descricao: entry.function.description,
      rotuloLeigo: meta.rotulo_leigo,
      trilhas: meta.trilhas,
      papeis: meta.papeis,
      execucao: mapExecucao(meta.execucao),
      parameters: (trilha: Trilha) => parametersForTrilha(entry.function.parameters, trilha),
    };
  });
}

export const CATALOGO: readonly CatalogTool[] = buildCatalog();

const POR_NOME = new Map(CATALOGO.map((tool) => [tool.name, tool]));

export const ACOES_CLINICAS = new Set(
  CATALOGO.filter((tool) => tool.execucao === 'acao_clinica').map((tool) => tool.name),
);

export const TOOLS_LEITURA_ANALISE = new Set(
  CATALOGO.filter(
    (tool) =>
      tool.execucao === 'servidor' ||
      tool.name === 'obter_serie' ||
      tool.name === 'montar_resumo',
  ).map((tool) => tool.name),
);

export const TOOLS_SERVIDOR = new Set(
  CATALOGO.filter((tool) => tool.execucao === 'servidor').map((tool) => tool.name),
);

export function findCatalogTool(name: string): CatalogTool | undefined {
  return POR_NOME.get(name);
}

export function toolsForMembro(trilha: Trilha, papel: Papel): CatalogTool[] {
  const papelEfetivo: Papel = papel === 'admin_instituicao' ? 'gestao' : papel;
  return CATALOGO.filter(
    (tool) =>
      tool.trilhas.includes(trilha) &&
      (tool.papeis.includes(papel) || tool.papeis.includes(papelEfetivo)),
  );
}

/**
 * Cliente e ação clínica rodam no app. Servidor: seed/stub no edge (Onda 5 = dados reais).
 * Só marca indisponível quando a tool não existe para a trilha/papel.
 */
export function motivoIndisponivel(
  name: string,
  trilha: Trilha,
  papel: Papel,
): MotivoIndisponivel | null {
  const tool = findCatalogTool(name);
  if (!tool) return 'trilha_indisponivel';
  const disponivel = toolsForMembro(trilha, papel).some((candidate) => candidate.name === name);
  if (!disponivel) return 'trilha_indisponivel';
  return null;
}

const KEYWORDS_NAO_SUPORTADAS = new Set([
  'minLength',
  'maxLength',
  'minItems',
  'maxItems',
  'minimum',
  'maximum',
]);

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

export function erroEstruturado(
  codigo: string,
  mensagem_usuario: string,
  sugestao: string | null = null,
): { ok: false; erro: { codigo: string; mensagem_usuario: string; sugestao: string | null } } {
  return { ok: false, erro: { codigo, mensagem_usuario, sugestao } };
}

export function comEnvelope(
  toolCallId: string,
  resultado: Record<string, unknown>,
): Record<string, unknown> {
  return { tool_call_id: toolCallId, ...resultado };
}
