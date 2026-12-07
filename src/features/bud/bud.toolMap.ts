import type { CheckinCategoria } from '@/features/checkins/checkins.types';

import {
  CATEGORY_ID_TO_LEGACY,
  isCategoryUuid,
  isLegacyCategory,
  toRuntimeCategoryId,
} from './bud.constants';
import type {
  BudCategory,
  BudMetric,
  BudRefusalRule,
  BudToolCall,
  BudToolOutcome,
  BudUnavailableReason,
  GraphAthletes,
  GraphAxis,
  GraphCheckinSource,
  GraphCheckinWindow,
  GraphGrouping,
  GraphPeriod,
  GraphSpecPatch,
  GraphType,
  MetricQuery,
  PeriodDays,
} from './bud.types';

export interface CanonicalToolCall {
  nome: string;
  argumentos: unknown;
}

export interface CanonicalToolResult {
  ok: boolean;
  dados?: unknown;
  erro?: { codigo: string; mensagem_usuario: string; sugestao: string | null; mensagem?: string };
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
  anexo_nao_salvavel: 'ANEXO_NAO_SALVAVEL',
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
  // Catálogo 2.1: { preset, de, ate } — de/ate só obrigatórios em custom.
  if (isString(value.preset)) {
    if (value.preset === '7d') return { tipo: 'ultimos_dias', dias: 7 };
    if (value.preset === '30d') return { tipo: 'ultimos_dias', dias: 30 };
    if (value.preset === '90d') return { tipo: 'ultimos_dias', dias: 90 };
    if (value.preset === 'ciclo') return { tipo: 'ciclo' };
    if (value.preset === 'custom') {
      if (isString(value.de) && isString(value.ate)) {
        return { tipo: 'intervalo', inicio: value.de, fim: value.ate };
      }
      return null;
    }
  }
  // Legado 2.0: { tipo, dias | inicio/fim }
  if (
    value.tipo === 'ultimos_dias' &&
    (value.dias === 7 || value.dias === 30 || value.dias === 90)
  ) {
    return { tipo: 'ultimos_dias', dias: value.dias as PeriodDays };
  }
  if (value.tipo === 'ciclo') return { tipo: 'ciclo' };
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
  const items = value.filter(
    (item): item is string => isString(item) && (isLegacyCategory(item) || isCategoryUuid(item)),
  );
  return items.length > 0 && items.length === value.length ? items : null;
}

const CHECKIN_CATEGORIES: readonly CheckinCategoria[] = ['Sub-17', 'Sub-20'];

const WINDOW_FROM_CANONICAL: Record<string, GraphCheckinWindow> = {
  prescricao: 'prescricao',
  '7d': 7,
  '30d': 30,
};

function parseAxis(value: unknown): GraphAxis | undefined {
  return isString(value) ? { rotulo: value } : undefined;
}

function parseCheckin(value: unknown): GraphCheckinSource | null {
  if (!isRecord(value) || !isString(value.modelo_id) || !isString(value.medida)) return null;
  const janela = WINDOW_FROM_CANONICAL[String(value.janela)];
  if (janela === undefined) return null;
  const base = {
    modeloId: value.modelo_id,
    modeloNome: '',
    medida: value.medida,
    medidaRotulo: '',
    alvoRotulo: '',
    janela,
  };
  if (value.alvo_tipo === 'participante' && Array.isArray(value.participante_ids)) {
    const ids = value.participante_ids.filter(isString);
    return ids.length > 0 ? { ...base, alvo: { tipo: 'atletas', ids } } : null;
  }
  if (value.alvo_tipo !== 'categoria') return null;

  // Catálogo 2.1: categoria_id (uuid). Legado: categoria ("Sub-17").
  const categoriaId = isString(value.categoria_id) ? value.categoria_id : null;
  const categoriaLegacy = isString(value.categoria) ? value.categoria : null;
  if (categoriaId && isCategoryUuid(categoriaId)) {
    const fromLegacyLabel = CHECKIN_CATEGORIES.find((item) => item === categoriaLegacy);
    const checkinCategoria: CheckinCategoria =
      fromLegacyLabel ??
      (CATEGORY_ID_TO_LEGACY[categoriaId] === 'sub_17' ? 'Sub-17' : 'Sub-20');
    return {
      ...base,
      alvo: { tipo: 'categoria', categoria: checkinCategoria },
      alvoRotulo: categoriaId,
    };
  }
  const categoria = CHECKIN_CATEGORIES.find((item) => item === categoriaLegacy);
  if (categoria) {
    return { ...base, alvo: { tipo: 'categoria', categoria } };
  }
  return null;
}

function toCanonicalCheckin(source: GraphCheckinSource | undefined) {
  if (!source) return null;
  const janela = source.janela === 'prescricao' ? 'prescricao' : `${source.janela}d`;
  const categoriaId =
    source.alvo.tipo === 'categoria'
      ? isCategoryUuid(source.alvoRotulo)
        ? source.alvoRotulo
        : toRuntimeCategoryId(
            source.alvo.categoria === 'Sub-17'
              ? 'sub_17'
              : source.alvo.categoria === 'Sub-20'
                ? 'sub_17'
                : 'elenco_todo',
          )
      : null;
  return {
    modelo_id: source.modeloId,
    medida: source.medida,
    alvo_tipo: source.alvo.tipo === 'atletas' ? 'participante' : 'categoria',
    participante_ids: source.alvo.tipo === 'atletas' ? source.alvo.ids : null,
    categoria_id: categoriaId,
    categoria: source.alvo.tipo === 'categoria' ? source.alvo.categoria : null,
    janela,
  };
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
  const eixoX = parseAxis(value.eixo_x_rotulo);
  const eixoY = parseAxis(value.eixo_y_rotulo);
  if (eixoX) patch.eixo_x = eixoX;
  if (eixoY) patch.eixo_y = eixoY;
  if (value.checkin !== null && value.checkin !== undefined) {
    const checkin = parseCheckin(value.checkin);
    if (!checkin) return null;
    patch.fonte = 'checkin_prescrito';
    patch.checkin = checkin;
  } else if (value.fonte === 'metrica') {
    patch.fonte = 'metrica';
    patch.checkin = undefined;
  } else if (value.fonte === 'anexo') {
    patch.fonte = 'anexo';
    patch.checkin = undefined;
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
      if (!isString(argumentos.tipo)) return invalidCall(id, nome, argumentos);
      const eixoX = parseAxis(argumentos.eixo_x_rotulo);
      const eixoY = parseAxis(argumentos.eixo_y_rotulo);
      if (argumentos.fonte === 'anexo') {
        const serieIds = Array.isArray(argumentos.anexo_serie_ids)
          ? argumentos.anexo_serie_ids.filter(isString)
          : [];
        if (serieIds.length === 0) return invalidCall(id, nome, argumentos);
        return {
          id,
          nome: 'criar_grafico',
          argumentos: {
            spec: {
              metrica: 'engajamento',
              periodo: { tipo: 'ultimos_dias', dias: 30 },
              categoria: ['elenco_todo'],
              atletas: { modo: 'todos' },
              agrupamento: 'data',
              origem: 'chat',
              tipo: argumentos.tipo as GraphType,
              fonte: 'anexo',
              ...(isString(argumentos.titulo) ? { titulo: argumentos.titulo } : {}),
              ...(eixoX ? { eixo_x: eixoX } : {}),
              ...(eixoY ? { eixo_y: eixoY } : {}),
            },
          },
        };
      }
      const query = parseQuery(argumentos);
      if (!query) return invalidCall(id, nome, argumentos);
      const checkin =
        argumentos.fonte === 'checkin_prescrito' ? parseCheckin(argumentos.checkin) : null;
      if (argumentos.fonte === 'checkin_prescrito' && !checkin) {
        return invalidCall(id, nome, argumentos);
      }
      return {
        id,
        nome: 'criar_grafico',
        argumentos: {
          spec: {
            ...query,
            origem: 'chat',
            tipo: argumentos.tipo as GraphType,
            ...(isString(argumentos.titulo) ? { titulo: argumentos.titulo } : {}),
            ...(eixoX ? { eixo_x: eixoX } : {}),
            ...(eixoY ? { eixo_y: eixoY } : {}),
            ...(checkin ? { fonte: 'checkin_prescrito' as const, checkin } : {}),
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
    case 'prescrever_checkin':
      return { id, nome: 'prescrever_checkin', argumentos };
    case 'registrar_intervencao':
      return { id, nome: 'registrar_intervencao', argumentos };
    case 'montar_resumo':
      // Cliente desenha ResumoSpec; stub aceita o payload e devolve ok.
      return {
        id,
        nome: 'ferramenta_indisponivel',
        argumentos: {
          ferramenta: 'montar_resumo',
          motivo: 'integracao_pendente',
          argumentos: { resultado: { ok: true, ...argumentos }, original: argumentos },
        },
      };
    default:
      return {
        id,
        nome: 'ferramenta_indisponivel',
        argumentos: { ferramenta: nome, motivo: 'integracao_pendente', argumentos },
      };
  }
}

function flatPeriod(periodo: GraphPeriod) {
  if (periodo.tipo === 'ciclo') return { preset: 'ciclo', de: null, ate: null };
  if (periodo.tipo === 'ultimos_dias') {
    const preset = periodo.dias === 7 ? '7d' : periodo.dias === 90 ? '90d' : '30d';
    return { preset, de: null, ate: null };
  }
  return { preset: 'custom', de: periodo.inicio, ate: periodo.fim };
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
          eixo_x_rotulo: spec.eixo_x?.rotulo ?? null,
          eixo_y_rotulo: spec.eixo_y?.rotulo ?? null,
          fonte: spec.fonte ?? 'metrica',
          checkin: toCanonicalCheckin(spec.checkin),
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
            eixo_x_rotulo: patch.eixo_x?.rotulo ?? null,
            eixo_y_rotulo: patch.eixo_y?.rotulo ?? null,
            fonte: patch.fonte ?? null,
            checkin: toCanonicalCheckin(patch.checkin),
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
    case 'prescrever_checkin':
      return { nome: 'prescrever_checkin', argumentos: call.argumentos };
    case 'registrar_intervencao':
      return { nome: 'registrar_intervencao', argumentos: call.argumentos };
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
        mensagem_usuario: outcome.mensagem,
        sugestao: null,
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
      const fonteAnexo =
        isRecord(version) && (version.fonte === 'anexo' || version.salvavel === false);
      return {
        ok: true,
        dados: {
          rascunho_id: id,
          versao,
          salvavel: !fonteAnexo,
          densidade: {
            reagrupado_de: null,
            reagrupado_para: null,
            top_n: null,
            filtro_no_card: true,
          },
          ...(isRecord(version) ? version : {}),
          // Garante salvavel=false mesmo se version espalhar salvavel omitido.
          ...(fonteAnexo ? { salvavel: false } : {}),
        },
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
    case 'ferramenta_indisponivel': {
      const dados = outcome.dados as { ferramenta: string; resultado?: unknown };
      if (isRecord(dados.resultado)) return dados.resultado as unknown as CanonicalToolResult;
      return { ok: true, dados };
    }
    default:
      return { ok: true, dados: outcome.dados };
  }
}
