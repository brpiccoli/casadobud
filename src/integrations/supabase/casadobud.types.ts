/**
 * Tipos do schema `casadobud` (espelho das migrações Onda 0 + ajustes 03/12).
 * TODO(Bruno): substituir por saída de `supabase gen types` após aplicar no branch remoto.
 */

export type CasadobudTipoInstituicao = 'clube' | 'escola' | 'empresa' | 'clinica' | 'outro';
export type CasadobudPapel = 'psicologo' | 'gestao' | 'admin_instituicao';
export type CasadobudTema = 'escuro' | 'claro';
export type CasadobudTrilha = 'clube' | 'instituicao';

export type CasadobudIntervencaoTipo =
  | 'presencial'
  | 'telefone'
  | 'mensagem'
  | 'nao_conseguiu';

export type CasadobudIntervencaoDesfecho =
  | 'seguro_com_plano'
  | 'encaminhado'
  | 'acionado_emergencia'
  | 'sem_risco_atual';

export type CasadobudPasso3Desfecho = 'tratar_aqui' | 'rastrear_mais' | 'encaminhar';

export interface CasadobudInstituicao {
  id: string;
  nome: string;
  tipo: CasadobudTipoInstituicao;
  trilha: CasadobudTrilha;
  estado: 'implantacao' | 'ativa' | 'encerrada';
  modulos: string[];
}

export interface CasadobudMembro {
  id: string;
  user_id: string;
  instituicao_id: string;
  papel: CasadobudPapel;
  nome: string;
  email: string;
  ativo: boolean;
}

export interface CasadobudMembroPreferencia {
  membro_id: string;
  tema: CasadobudTema;
  notificacoes: Record<string, unknown>;
  atualizado_em: string;
}

export interface CasadobudDashboard {
  id: string;
  membro_id: string;
  /** Filtro de categoria do layout (`grupo.id[]`). Vazio = todas. */
  filtro_grupos: string[];
  criado_em: string;
  atualizado_em: string;
}

export interface CasadobudCheckinModeloItem {
  id: string;
  rotulo: string;
  escala: 7;
}

export interface CasadobudCheckinModelo {
  id: string;
  instituicao_id: string;
  nome: string;
  itens: CasadobudCheckinModeloItem[];
  criado_por: string | null;
  criado_em: string;
}

export interface CasadobudCheckinLembrete {
  horario: string;
  repetir_a_cada_h: 2 | 3 | 4 | 6;
  max_por_dia: number;
}

export interface CasadobudIntervencao {
  id: string;
  participante_id: string;
  membro_id: string;
  alerta_id: string | null;
  tipo: CasadobudIntervencaoTipo;
  quando: string;
  nota: string;
  desfecho: CasadobudIntervencaoDesfecho;
  passo3_eixos: Record<string, string> | null;
  passo3_desfecho: CasadobudPasso3Desfecho | null;
  janela_id: string | null;
  criado_em: string;
}

/** GraphSpec: eixos obrigatórios em linha/barras/área personalizados. */
export interface CasadobudGraphAxis {
  rotulo: string;
}

export interface CasadobudVocabularioRow {
  tipo_instituicao: CasadobudTipoInstituicao;
  chave: string;
  singular: string;
  plural: string;
  genero: 'm' | 'f' | 'n' | null;
}

export interface CasadobudFnMembroAtual {
  membro_id: string;
  papel: CasadobudPapel;
  instituicao_id: string;
  tipo: CasadobudTipoInstituicao;
  trilha: CasadobudTrilha;
  grupos: string[];
}

/** RPCs / outbox confirmados nas migrações 03/12. */
export type CasadobudRpcName =
  | 'prescrever_checkin'
  | 'revogar_vinculo'
  | 'enviar_smhat2'
  | 'enviar_smhat_lembrete'
  | 'registrar_intervencao'
  | 'fn_checkin_serie'
  | 'fn_checkin_fontes'
  | 'fn_graph_spec_eixos_ok';

export type CasadobudOutboxEvent =
  | 'alerta.criado'
  | 'alerta.reconhecido'
  | 'alerta.escalado'
  | 'alerta.contato_registrado'
  | 'checkin.prescrito'
  | 'checkin.respondido'
  | 'smhat.enviada'
  | 'smhat.lembrete'
  | 'vinculo.revogado';
