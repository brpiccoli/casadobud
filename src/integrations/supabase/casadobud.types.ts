/**
 * Tipos do schema `casadobud` (espelho da migração Onda 0).
 * TODO(Bruno): substituir por saída de `supabase gen types` após aplicar a migração.
 */

export type CasadobudTipoInstituicao = 'clube' | 'escola' | 'empresa' | 'clinica' | 'outro';
export type CasadobudPapel = 'psicologo' | 'gestao' | 'admin_instituicao';
export type CasadobudTema = 'escuro' | 'claro';

export interface CasadobudInstituicao {
  id: string;
  nome: string;
  tipo: CasadobudTipoInstituicao;
  trilha: 'clube' | 'instituicao';
  estado: 'implantacao' | 'ativa' | 'encerrada';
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
  trilha: 'clube' | 'instituicao';
  grupos: string[];
}
