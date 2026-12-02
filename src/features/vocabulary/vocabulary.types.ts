export type InstituicaoTipo = 'clube' | 'escola' | 'empresa' | 'clinica' | 'outro';

export type Trilha = 'clube' | 'instituicao';

export type VocabularyKey =
  | 'participante'
  | 'grupo'
  | 'conjunto'
  | 'ciclo'
  | 'gestao'
  | 'janela'
  | 'evento_exemplos'
  | 'instituicao'
  | 'produto_plano'
  | 'email_exemplo';

export interface VocabularyTerm {
  singular: string;
  plural: string;
}

export type VocabularyMap = Record<VocabularyKey, VocabularyTerm>;

export interface TranslateOptions {
  plural?: boolean;
  maiuscula?: boolean;
}

export interface MemberContext {
  tipo: InstituicaoTipo;
  trilha: Trilha;
  instituicaoNome: string;
  papel: 'psicologo' | 'gestao' | 'admin_instituicao';
  vocabulario: VocabularyMap;
}
