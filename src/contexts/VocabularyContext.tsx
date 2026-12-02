import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';

import {
  DEFAULT_MEMBER_TIPO,
  NON_SELECTION_BANNER_BY_TIPO,
} from '@/features/vocabulary/vocabulary.constants';
import type {
  InstituicaoTipo,
  MemberContext,
  TranslateOptions,
  Trilha,
  VocabularyKey,
  VocabularyMap,
} from '@/features/vocabulary/vocabulary.types';
import {
  translateTerm,
  trilhaFromTipo,
  vocabularyForTipo,
} from '@/features/vocabulary/vocabulary.utils';

interface VocabularyContextValue {
  tipo: InstituicaoTipo;
  trilha: Trilha;
  instituicaoNome: string;
  papel: MemberContext['papel'];
  vocabulario: VocabularyMap;
  t: (key: VocabularyKey, options?: TranslateOptions) => string;
  nonSelectionBanner: string;
}

const VocabularyContext = createContext<VocabularyContextValue | undefined>(undefined);

export interface VocabularyProviderProps {
  children: ReactNode;
  /** Override until `fn_contexto_membro()` is wired. Defaults to clube (Figma frames). */
  tipo?: InstituicaoTipo;
  instituicaoNome?: string;
  papel?: MemberContext['papel'];
  vocabularioOverride?: Partial<VocabularyMap>;
}

export function VocabularyProvider({
  children,
  tipo = DEFAULT_MEMBER_TIPO,
  instituicaoNome = '',
  papel = 'psicologo',
  vocabularioOverride,
}: VocabularyProviderProps) {
  const vocabulario = useMemo(() => {
    const base = vocabularyForTipo(tipo);
    return vocabularioOverride ? { ...base, ...vocabularioOverride } : base;
  }, [tipo, vocabularioOverride]);

  const t = useCallback(
    (key: VocabularyKey, options?: TranslateOptions) => translateTerm(vocabulario, key, options),
    [vocabulario],
  );

  const value = useMemo<VocabularyContextValue>(
    () => ({
      tipo,
      trilha: trilhaFromTipo(tipo),
      instituicaoNome,
      papel,
      vocabulario,
      t,
      nonSelectionBanner: NON_SELECTION_BANNER_BY_TIPO[tipo],
    }),
    [tipo, instituicaoNome, papel, vocabulario, t],
  );

  return <VocabularyContext.Provider value={value}>{children}</VocabularyContext.Provider>;
}

export function useVocabulary() {
  const context = useContext(VocabularyContext);
  if (!context) {
    throw new Error('useVocabulary must be used within a VocabularyProvider');
  }
  return context;
}
