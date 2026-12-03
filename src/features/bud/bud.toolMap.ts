import type {
  BudCategory,
  BudMetric,
  BudRefusalRule,
  BudToolCall,
  BudToolOutcome,
  BudUnavailableReason,
  GraphAthletes,
  GraphGrouping,
  GraphPeriod,
  GraphSpecPatch,
  GraphType,
  MetricQuery,
} from './bud.types';

export interface CanonicalToolCall {
  nome: string;
  argumentos: unknown;
}

export interface CanonicalToolResult {
  ok: boolean;
  dados?: unknown;
  erro?: { codigo: string; mensagem: string };
}

export interface BudSeriesResolver {
  getVersion: (graphId: string, version: number) => unknown;
}

type JsonRecord = Record<string, unknown>;

const ERROR_CODES: Record<string, string> = {
  metrica_fora_do_enum: 'METRICA_FORA_DICIONARIO',
  categoria_fora_do_enum: 'PARAMETRO_INVALIDO',
  categoria_nao_permitida: 'RBAC_NEGADO',
  tipo_fora_do_enum: 'PARAMETRO_INVALIDO',
  spec_invalido: 'PARAMETRO_INVALIDO',
  grafico_nao_encontrado: 'NAO_ENCONTRADO',
  sem_dados: 'SEM_DADOS',
  fora_do_modo_voz: 'PARAMETRO_INVALIDO',
  trilha_indisponivel: 'TRILHA_INDISPONIVEL',
  integracao_pendente: 'INTEGRACAO_PENDENTE',
};

const REFUSAL_RULES: readonly BudRefusalRule[] = [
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
];

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function parsePeriod(value: unknown): GraphPeriod | null {
  if (!isRecord(value)) return null;
  if (value.tipo === 'ultimos_dias' && (value.dias === 7 || value.dias === 30)) {
    return { tipo: 'ultimos_dias', dias: value.dias };
  }
  if (value.tipo === 'intervalo' && isString(value.inicio) && isString(value.fim)) {
    return { tipo: 'intervalo', inicio: value.inicio, fim: value.fim };
  }
  return null;
}

function parseAthletes(value: unknown): GraphAthletes | null {
  if (!isRecord(value)) return null;
  if (value.modo === 'todos') return { modo: 'todos' };
  if (value.modo === 'selecao' && Array.isArray(value.ids)) {
    const ids = value.ids.filter(isString);
    return ids.length > 0 ? { modo: 'selecao', ids } : null;
  }
  return null;
}

function parseCategories(value: unknown): BudCategory[] | null {
  if (!Array.isArray(value)) return null;
  const items = value.filter(isString);
  return items.length > 0 && items.length === value.length ? (items as BudCategory[]) : null;
}

function parseQuery(args: JsonRecord): MetricQuery | null {
  const periodo = parsePeriod(args.periodo);
  const atletas = parseAthletes(args.atletas);
  const categoria = parseCategories(args.categoria);
  if (!periodo || !atletas || !categoria) return null;
  if (!isString(args.metrica) || !isString(args.agrupamento)) return null;
  return {
    metrica: args.metrica as BudMetric,
    periodo,
    categoria,
    atletas,
    agrupamento: args.agrupamento as GraphGrouping,
  };
}

function parsePatch(value: unknown): GraphSpecPatch | null {
  if (!isRecord(value)) return null;
  const patch: GraphSpecPatch = {};
  if (isString(value.titulo)) patch.titulo = value.titulo;
  if (isString(value.tipo)) patch.tipo = value.tipo as GraphType;
  if (isString(value.metrica)) patch.metrica = value.metrica as BudMetric;
  if (isString(value.agrupamento)) patch.agrupamento = value.agrupamento as GraphGrouping;
  if (value.periodo !== null && value.periodo !== undefined) {
    const periodo = parsePeriod(value.periodo);
    if (!periodo) return null;
    patch.periodo = periodo;
  }
  if (value.categoria !== null && value.categoria !== undefined) {
    const categoria = parseCategories(value.categoria);
    if (!categoria) return null;
    patch.categoria = categoria;
  }
  if (value.atletas !== null && value.atletas !== undefined) {
    const atletas = parseAthletes(value.atletas);
    if (!atletas) return null;
    patch.atletas = atletas;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

function invalidCall(id: string, nome: string, argumentos: unknown): BudToolCall {
  return {
    id,
    nome: 'ferramenta_indisponivel',
    argumentos: { ferramenta: nome, motivo: 'parametro_invalido', argumentos },
  };
}

export function fromCanonicalCall(
  id: string,
  nome: string,
  argumentos: unknown,
  unavailable: BudUnavailableReason | null,
): BudToolCall {
  if (unavailable) {
    return {
      id,
      nome: 'ferramenta_indisponivel',
      argumentos: { ferramenta: nome, motivo: unavailable, argumentos },
    };
  }
  if (!isRecord(argumentos)) return invalidCall(id, nome, argumentos);

  switch (nome) {
    case 'obter_serie': {
      const query = parseQuery(argumentos);
      return query
        ? { id, nome: 'consultar_metricas', argumentos: query }
        : invalidCall(id, nome, argumentos);
    }
    case 'montar_grafico': {
      const query = parseQuery(argumentos);
      if (!query || !isString(argumentos.tipo)) return invalidCall(id, nome, argumentos);
      return {
        id,
        nome: 'criar_grafico',
        argumentos: {
          spec: {
            ...query,
            origem: 'chat',
            tipo: argumentos.tipo as GraphType,
            ...(isString(argumentos.titulo) ? { titulo: argumentos.titulo } : {}),
          },
        },
      };
    }
    case 'ajustar_grafico': {
      const patch = parsePatch(argumentos.mudancas);
      if (!isString(argumentos.rascunho_id) || !patch) return invalidCall(id, nome, argumentos);
      return { id, nome: 'ajustar_grafico', argumentos: { id: argumentos.rascunho_id, patch } };
    }
    case 'salvar_no_dashboard':
      return isString(argumentos.rascunho_id)
        ? { id, nome: 'salvar_grafico', argumentos: { id: argumentos.rascunho_id } }
        : invalidCall(id, nome, argumentos);
    case 'descartar':
      return isString(argumentos.rascunho_id)
        ? { id, nome: 'descartar_grafico', argumentos: { id: argumentos.rascunho_id } }
        : invalidCall(id, nome, argumentos);
    case 'explicar_recusa': {
      const regra = REFUSAL_RULES.find((rule) => rule === argumentos.regra_violada);
      if (!regra) return invalidCall(id, nome, argumentos);
      return {
        id,
        nome: 'explicar_recusa',
        argumentos: { pedido: isString(argumentos.pedido) ? argumentos.pedido : '', regra },
      };
    }
    default:
      return {
        id,
        nome: 'ferramenta_indisponivel',
        argumentos: { ferramenta: nome, motivo: 'integracao_pendente', argumentos },
      };
  }
}

function flatPeriod(periodo: GraphPeriod) {
  return periodo.tipo === 'ultimos_dias'
    ? { tipo: periodo.tipo, dias: periodo.dias, inicio: null, fim: null }
    : { tipo: periodo.tipo, dias: null, inicio: periodo.inicio, fim: periodo.fim };
}

function flatAthletes(atletas: GraphAthletes) {
  return atletas.modo === 'todos'
    ? { modo: 'todos', ids: null }
    : { modo: 'selecao', ids: atletas.ids };
}

export function toCanonicalCall(call: BudToolCall): CanonicalToolCall {
  switch (call.nome) {
    case 'consultar_metricas': {
      const query = call.argumentos;
      return {
        nome: 'obter_serie',
        argumentos: {
          metrica: query.metrica,
          periodo: flatPeriod(query.periodo),
          categoria: query.categoria,
          atletas: flatAthletes(query.atletas),
          agrupamento: query.agrupamento,
        },
      };
    }
    case 'criar_grafico': {
      const { spec } = call.argumentos;
      return {
        nome: 'montar_grafico',
        argumentos: {
          preset_id: null,
          titulo: spec.titulo ?? null,
          tipo: spec.tipo,
          metrica: spec.metrica,
          periodo: flatPeriod(spec.periodo),
          categoria: spec.categoria,
          atletas: flatAthletes(spec.atletas),
          agrupamento: spec.agrupamento,
        },
      };
    }
    case 'ajustar_grafico': {
      const { id, patch } = call.argumentos;
      return {
        nome: 'ajustar_grafico',
        argumentos: {
          rascunho_id: id,
          versao_base: null,
          mudancas: {
            titulo: patch.titulo ?? null,
            tipo: patch.tipo ?? null,
            metrica: patch.metrica ?? null,
            periodo: patch.periodo ? flatPeriod(patch.periodo) : null,
            categoria: patch.categoria ?? null,
            atletas: patch.atletas ? flatAthletes(patch.atletas) : null,
            agrupamento: patch.agrupamento ?? null,
          },
          pedido_texto: null,
        },
      };
    }
    case 'salvar_grafico':
      return {
        nome: 'salvar_no_dashboard',
        argumentos: { rascunho_id: call.argumentos.id, versao: null, titulo: null },
      };
    case 'descartar_grafico':
      return { nome: 'descartar', argumentos: { rascunho_id: call.argumentos.id } };
    case 'explicar_recusa':
      return {
        nome: 'explicar_recusa',
        argumentos: { pedido: call.argumentos.pedido, regra_violada: call.argumentos.regra },
      };
    case 'ferramenta_indisponivel':
      return { nome: call.argumentos.ferramenta, argumentos: call.argumentos.argumentos ?? {} };
    case 'abrir_no_builder':
      return { nome: 'abrir_no_builder', argumentos: { id: call.argumentos.id } };
    case 'confirmar_por_voz':
      return {
        nome: 'confirmar_por_voz',
        argumentos: { id: call.argumentos.id, resposta: call.argumentos.resposta },
      };
  }
}

export function toCanonicalResult(
  outcome: BudToolOutcome,
  resolver: BudSeriesResolver,
): CanonicalToolResult {
  if (!outcome.ok) {
    return {
      ok: false,
      erro: {
        codigo: ERROR_CODES[outcome.erro] ?? 'ERRO',
        mensagem: outcome.mensagem,
      },
    };
  }

  switch (outcome.nome) {
    case 'consultar_metricas':
      return { ok: true, dados: outcome.dados };
    case 'criar_grafico':
    case 'ajustar_grafico': {
      const { id, versao } = outcome.dados;
      const version = resolver.getVersion(id, versao);
      return {
        ok: true,
        dados: { rascunho_id: id, versao, ...(isRecord(version) ? version : {}) },
      };
    }
    case 'salvar_grafico':
      return {
        ok: true,
        dados: { rascunho_id: outcome.dados.id, status: outcome.dados.status },
      };
    case 'descartar_grafico':
      return {
        ok: true,
        dados: { rascunho_id: outcome.dados.id, status: outcome.dados.status },
      };
    case 'explicar_recusa':
      return { ok: true, dados: outcome.dados };
    default:
      return { ok: true, dados: outcome.dados };
  }
}
