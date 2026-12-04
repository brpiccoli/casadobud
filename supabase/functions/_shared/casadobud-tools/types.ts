export type Trilha = 'clube' | 'instituicao';

export type Papel = 'psicologo' | 'gestao' | 'admin_instituicao';

export type TipoInstituicao = 'clube' | 'escola' | 'empresa' | 'clinica' | 'outro';

export type ExecucaoTool = 'cliente' | 'servidor' | 'acao_clinica';

export type MotivoIndisponivel = 'trilha_indisponivel' | 'integracao_pendente';

export type JsonSchema = Record<string, unknown>;

export interface ErroToolEstruturado {
  codigo: string;
  mensagem_usuario: string;
  sugestao: string | null;
}

export interface CatalogTool {
  name: string;
  numero: number;
  descricao: string;
  rotuloLeigo: string;
  trilhas: readonly Trilha[];
  papeis: readonly Papel[];
  execucao: ExecucaoTool;
  parameters: (trilha: Trilha) => JsonSchema;
}

export interface OpenAiToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    strict: true;
    parameters: JsonSchema;
  };
}

export type HistoricoItem =
  | { tipo: 'user'; texto: string }
  | { tipo: 'bud'; texto: string }
  | { tipo: 'tool_call'; id: string; nome: string; argumentos: unknown }
  | { tipo: 'tool_result'; id: string; resultado: unknown };

export interface AnexoReferencia {
  id: string;
  nome: string;
  mime: string;
  storage_path: string;
}

export interface ContextoTela {
  tela: 'chat' | 'builder' | 'dashboard' | 'visao_participante' | 'voz_ao_vivo';
  participante_em_foco: string | null;
  grupo_ids_selecionados: string[];
  rascunho_em_foco: { rascunho_id: string; versao: number; titulo: string } | null;
  periodo_global: { preset: string } | null;
  dados_modo: 'placeholder' | 'seed' | 'real';
  categorias_permitidas: string[];
  roster: { id: string; nome: string; categoria: string }[];
  checkins: { modelo_id: string; nome: string; itens: { id: string; rotulo: string }[] }[];
}

export interface ChatRequestBody {
  acao: 'turno' | 'auditar';
  conversa_id: string | null;
  cliente_turno_id: string;
  rodada: number;
  mensagem: string;
  modo: 'texto' | 'ditado';
  /** Mesma função para chat e builder; default chat. */
  origem: 'chat' | 'builder';
  contexto_tela: ContextoTela;
  historico: HistoricoItem[];
  anexos: AnexoReferencia[];
}

export interface MembroAtual {
  membro_id: string;
  papel: Papel;
  instituicao_id: string;
  tipo: TipoInstituicao;
  trilha: Trilha;
  grupos: string[];
  nome: string;
  instituicao_nome: string;
}
