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

/** Banner de não-seleção (Spec §2) por tipo. */
export const NON_SELECTION_BANNER_BY_TIPO: Record<InstituicaoTipo, string> = {
  clube:
    'Dados de saúde mental não podem ser usados para decisões de seleção, escalação ou contrato.',
  escola:
    'A casadobud não deve ser usada para decisões de avaliação, matrícula ou medidas disciplinares.',
  empresa:
    'A casadobud não deve ser usada para decisões de contratação, promoção, desligamento ou avaliação de desempenho.',
  clinica:
    'A casadobud não deve ser usada para decisões que afetem a pessoa fora do cuidado.',
  outro:
    'A casadobud não deve ser usada para decisões que afetem a pessoa fora do cuidado.',
};

export const DEFAULT_MEMBER_TIPO: InstituicaoTipo = 'clube';
