import type { ReactNode } from 'react';

import type { ResumoSpec } from '@/features/resumo/resumo.types';

export interface ResumoProps {
  spec: ResumoSpec;
  className?: string;
  /** Ação no cabeçalho (ex.: Gerar novo). */
  headerAction?: ReactNode;
  /** Ação no rodapé (ex.: Ver anteriores). */
  footerAction?: ReactNode;
}
