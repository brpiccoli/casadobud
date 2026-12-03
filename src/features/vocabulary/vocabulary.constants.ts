import type { InstituicaoTipo, VocabularyKey, VocabularyMap } from './vocabulary.types';

const NEUTRAL: VocabularyMap = {
  participante: { singular: 'participante', plural: 'participantes' },
  grupo: { singular: 'grupo', plural: 'grupos' },
  conjunto: { singular: 'todos os participantes', plural: 'todos os participantes' },
  ciclo: { singular: 'ciclo', plural: 'ciclos' },
  gestao: { singular: 'gestão', plural: 'gestões' },
  janela: { singular: 'pesquisa do mês', plural: 'pesquisas do mês' },
  evento_exemplos: { singular: '', plural: '' },
  instituicao: { singular: 'instituição', plural: 'instituições' },
  produto_plano: { singular: 'casadobud · instituições', plural: 'casadobud · instituições' },
  email_exemplo: { singular: 'voce@instituicao.com.br', plural: 'voce@instituicao.com.br' },
};

const CLUBE: VocabularyMap = {
  participante: { singular: 'atleta', plural: 'atletas' },
  grupo: { singular: 'categoria', plural: 'categorias' },
  conjunto: { singular: 'elenco', plural: 'elencos' },
  ciclo: { singular: 'temporada', plural: 'temporadas' },
  gestao: { singular: 'comissão técnica', plural: 'comissões técnicas' },
  janela: { singular: 'janela', plural: 'janelas' },
  evento_exemplos: {
    singular: 'lesão, deseleção, grande competição',
    plural: 'lesão, deseleção, grande competição',
  },
  instituicao: { singular: 'clube', plural: 'clubes' },
  produto_plano: { singular: 'casadobud · clubes', plural: 'casadobud · clubes' },
  email_exemplo: { singular: 'voce@clube.com.br', plural: 'voce@clube.com.br' },
};

export const VOCABULARY_BY_TIPO: Record<InstituicaoTipo, VocabularyMap> = {
  clube: CLUBE,
  escola: NEUTRAL,
  empresa: NEUTRAL,
  clinica: NEUTRAL,
  outro: NEUTRAL,
};

/**
 * Texto de `{regra_nao_selecao}`: vive só no prompt do modelo (e na recusa do Bud), nunca em banner.
 * Completa a frase "Dados de saúde mental nunca servem para decidir …".
 */
export const NON_SELECTION_RULE_BY_TIPO: Record<InstituicaoTipo, string> = {
  clube: 'seleção, escalação ou contrato',
  escola: 'avaliação, matrícula ou medidas disciplinares',
  empresa: 'contratação, promoção, desligamento ou avaliação de desempenho',
  clinica: 'decisões que afetem a pessoa fora do cuidado',
  outro: 'decisões que afetem a pessoa fora do cuidado',
};

export const VOCABULARY_KEYS: readonly VocabularyKey[] = [
  'participante',
  'grupo',
  'conjunto',
  'ciclo',
  'gestao',
  'janela',
  'evento_exemplos',
  'instituicao',
  'produto_plano',
  'email_exemplo',
] as const;

export const DEFAULT_MEMBER_TIPO: InstituicaoTipo = 'clube';
