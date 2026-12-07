import type { CheckinCategoria } from '@/features/checkins/checkins.types';
import type { ChartKind, DashboardPeriod } from '@/features/charts/charts.types';
import type { InstituicaoTipo } from '@/features/vocabulary/vocabulary.types';

export type BudMetric =
  | 'check_ins'
  | 'sono'
  | 'humor'
  | 'engajamento'
  | 'ritmo'
  // Catálogo 2.1 (clube)
  | 'escore_instrumento'
  | 'flag_positivo'
  | 'pct_janela_concluida'
  | 'dias_atraso'
  | 'adesao_pesquisa'
  | 'item_bemestar'
  | 'composto_bemestar'
  | 'adesao_checkin'
  // Catálogo 2.1 (instituição)
  | 'phq4_faixa'
  | 'qv_dimensao'
  | 'eq_vas_mediana'
  | 'wpai_mediana';

/** Legado (placeholder) ou uuid de grupo em runtime (catálogo 2.1). */
export type BudCategoryLegacy = 'sub_15' | 'sub_17' | 'elenco_todo';

export type BudCategory = BudCategoryLegacy | (string & {});

export type GraphType = 'linha' | 'barras' | 'donut' | 'area' | 'kpi';

export type GraphGrouping =
  | 'dia_semana'
  | 'data'
  | 'atleta'
  | 'grupo'
  | 'janela'
  | 'dominio'
  | 'faixa';

export type GraphOrigin = 'predefinido' | 'chat';

export type PeriodDays = 7 | 30 | 90;

export type GraphPeriod =
  | { tipo: 'ultimos_dias'; dias: PeriodDays }
  | { tipo: 'ciclo' }
  | { tipo: 'intervalo'; inicio: string; fim: string };

export type GraphAthletes = { modo: 'todos' } | { modo: 'selecao'; ids: string[] };

export interface SeriePoint {
  rotulo: string;
  valor: number;
}

export interface SerieSummary {
  valor: number;
  variacao: number;
}

export interface Serie {
  id: string;
  rotulo: string;
  categoria: BudCategory;
  pontos: SeriePoint[];
  resumo: SerieSummary;
}

export interface GraphAxis {
  rotulo: string;
}

export type GraphSource = 'metrica' | 'checkin_prescrito' | 'anexo';

export type GraphCheckinTarget =
  { tipo: 'atletas'; ids: string[] } | { tipo: 'categoria'; categoria: CheckinCategoria };

export type GraphCheckinWindow = 'prescricao' | 7 | 30;

/** Fonte "Check-in prescrito": o check-in pelo nome, o item ou o composto, e para quem. */
export interface GraphCheckinSource {
  modeloId: string;
  modeloNome: string;
  /** `composto` ou o id de um item do modelo. */
  medida: string;
  medidaRotulo: string;
  alvo: GraphCheckinTarget;
  alvoRotulo: string;
  janela: GraphCheckinWindow;
}

export interface GraphSpec {
  id: string;
  titulo: string;
  versao: number;
  origem: GraphOrigin;
  tipo: GraphType;
  metrica: BudMetric;
  periodo: GraphPeriod;
  categoria: BudCategory[];
  atletas: GraphAthletes;
  agrupamento: GraphGrouping;
  series: Serie[];
  /** Obrigatórios em linha, barras e área (comparação inclusa). */
  eixo_x?: GraphAxis;
  eixo_y?: GraphAxis;
  /** Ausente = métricas do app. */
  fonte?: GraphSource;
  checkin?: GraphCheckinSource;
}

export type GraphSpecInput = Omit<GraphSpec, 'id' | 'versao' | 'series' | 'titulo'> & {
  titulo?: string;
};

export type GraphSpecPatch = Partial<
  Pick<
    GraphSpec,
    | 'titulo'
    | 'tipo'
    | 'metrica'
    | 'periodo'
    | 'categoria'
    | 'atletas'
    | 'agrupamento'
    | 'eixo_x'
    | 'eixo_y'
    | 'fonte'
    | 'checkin'
  >
>;

export type MetricQuery = Pick<
  GraphSpec,
  'metrica' | 'periodo' | 'categoria' | 'atletas' | 'agrupamento'
>;

export interface Athlete {
  id: string;
  nome: string;
  categoria: Exclude<BudCategory, 'elenco_todo'>;
}

export type BudScreen = 'chat' | 'builder' | 'dashboard' | 'voz_ao_vivo';

export type BudMode = 'texto' | 'voz_ditado' | 'voz_ao_vivo';

export type BudDataMode = 'placeholder' | 'seed' | 'real';

export type BudRole = 'psicologo';

export interface BudUser {
  nome: string;
  papel: BudRole;
  clube: string;
  instituicao_tipo: InstituicaoTipo;
  categorias_permitidas: BudCategory[];
}

export interface DashboardCardSnapshot {
  id: string;
  titulo: string;
  tipo: ChartKind;
}

export interface DashboardSnapshot {
  periodo_global: DashboardPeriod;
  cards: DashboardCardSnapshot[];
}

export interface CurrentSelection {
  categoria: BudCategory[];
  atletas: string[];
}

export type PendingConfirmation =
  | { acao: 'salvar_grafico'; grafico_id: string }
  | {
      acao: 'prescrever_checkin' | 'registrar_intervencao';
      grafico_id: '';
      acao_id: string;
      argumentos: unknown;
    };

export interface BudHistoryMessage {
  papel: 'usuario' | 'bud';
  texto: string;
}

export interface SessionContext {
  usuario: BudUser;
  tela_atual: BudScreen;
  modo: BudMode;
  grafico_em_foco: GraphSpec | null;
  dashboard: DashboardSnapshot;
  selecao_atual: CurrentSelection;
  dados_modo: BudDataMode;
  historico: BudHistoryMessage[];
  confirmacao_pendente: PendingConfirmation | null;
}

export type BudToolName =
  | 'consultar_metricas'
  | 'criar_grafico'
  | 'ajustar_grafico'
  | 'salvar_grafico'
  | 'descartar_grafico'
  | 'abrir_no_builder'
  | 'confirmar_por_voz'
  | 'explicar_recusa'
  | 'prescrever_checkin'
  | 'registrar_intervencao'
  | 'ferramenta_indisponivel';

export type BudRefusalRule =
  | 'ranking'
  | 'media_escore_clinico'
  | 'item9'
  | 'conteudo_conversa'
  | 'fora_rbac'
  | 'fora_dicionario'
  | 'fora_trilha'
  | 'diagnostico'
  | 'acao_fora_das_tools'
  | 'decisao_selecao';

export interface BudRefusalAlternative {
  rotulo: string;
  pedido: string;
}

export type BudUnavailableReason =
  | 'trilha_indisponivel'
  | 'integracao_pendente'
  | 'parametro_invalido'
  | 'erro_estruturado';

export type VoiceConfirmationAnswer = 'salvar' | 'ajustar';

export interface BudToolArgsMap {
  consultar_metricas: MetricQuery;
  criar_grafico: { spec: GraphSpecInput };
  ajustar_grafico: { id: string; patch: GraphSpecPatch };
  salvar_grafico: { id: string };
  descartar_grafico: { id: string };
  abrir_no_builder: { id: string };
  confirmar_por_voz: { id: string; resposta: VoiceConfirmationAnswer };
  explicar_recusa: { pedido: string; regra: BudRefusalRule };
  prescrever_checkin: Record<string, unknown>;
  registrar_intervencao: Record<string, unknown>;
  ferramenta_indisponivel: {
    ferramenta: string;
    motivo: BudUnavailableReason;
    argumentos: unknown;
  };
}

export interface BudToolResultMap {
  consultar_metricas: { series: Serie[]; ilustrativo: boolean };
  criar_grafico: { id: string; versao: number };
  ajustar_grafico: { id: string; versao: number };
  salvar_grafico: { id: string; status: 'aguardando_confirmacao' | 'salvo' };
  descartar_grafico: { id: string; status: 'descartado' };
  abrir_no_builder: { id: string; rota: string };
  confirmar_por_voz: { id: string; status: 'salvo' | 'ajustando' };
  explicar_recusa: { mensagem: string; alternativas: BudRefusalAlternative[] };
  prescrever_checkin: { acao_id: string; status: 'aguardando_confirmacao' };
  registrar_intervencao: { acao_id: string; status: 'aguardando_confirmacao' };
  ferramenta_indisponivel: { ferramenta: string; resultado?: unknown };
}

export type BudToolCall = {
  [Name in BudToolName]: { id: string; nome: Name; argumentos: BudToolArgsMap[Name] };
}[BudToolName];

export type BudToolErrorCode =
  | 'metrica_fora_do_enum'
  | 'categoria_fora_do_enum'
  | 'categoria_nao_permitida'
  | 'tipo_fora_do_enum'
  | 'spec_invalido'
  | 'anexo_nao_salvavel'
  | 'grafico_nao_encontrado'
  | 'sem_dados'
  | 'fora_do_modo_voz'
  | 'trilha_indisponivel'
  | 'integracao_pendente';

export interface BudToolError {
  ok: false;
  erro: BudToolErrorCode;
  mensagem: string;
}

export type BudToolSuccess = {
  [Name in BudToolName]: { ok: true; nome: Name; dados: BudToolResultMap[Name] };
}[BudToolName];

export type BudToolOutcome = BudToolSuccess | (BudToolError & { nome: BudToolName });

export type GraphSpecValidation = { ok: true; spec: GraphSpec } | BudToolError;
