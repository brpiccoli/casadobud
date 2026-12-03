import { NON_SELECTION_RULE_BY_TIPO, VOCABULARY_BY_TIPO } from './vocabulary.constants';
import type {
  InstituicaoTipo,
  TranslateOptions,
  VocabularyKey,
  VocabularyMap,
  VocabularyTerm,
} from './vocabulary.types';

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function vocabularyForTipo(tipo: InstituicaoTipo): VocabularyMap {
  return VOCABULARY_BY_TIPO[tipo];
}

export function mergeVocabularyOverrides(
  base: VocabularyMap,
  overrides: Partial<Record<VocabularyKey, VocabularyTerm>>,
): VocabularyMap {
  return { ...base, ...overrides };
}

export function translateTerm(
  map: VocabularyMap,
  key: VocabularyKey,
  options: TranslateOptions = {},
): string {
  const term = map[key];
  const value = options.plural ? term.plural : term.singular;
  return options.maiuscula ? capitalize(value) : value;
}

/** Resolve tokens like `Saúde do {conjunto} (30 dias)` against the vocabulary map. */
export function resolveVocabularyTokens(template: string, map: VocabularyMap): string {
  return template.replace(/\{(\w+)\}/g, (full, key: string) => {
    if (key in map) {
      return map[key as VocabularyKey].singular;
    }
    return full;
  });
}

export function nonSelectionRule(tipo: InstituicaoTipo): string {
  return NON_SELECTION_RULE_BY_TIPO[tipo];
}

export function trilhaFromTipo(tipo: InstituicaoTipo): 'clube' | 'instituicao' {
  return tipo === 'clube' ? 'clube' : 'instituicao';
}
