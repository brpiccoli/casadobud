export type DigitandoVariant = 'sozinho' | 'com_rotulo';

export interface DigitandoProps {
  variant?: DigitandoVariant;
  /** Rótulo ao lado do balão (só em `com_rotulo`). */
  rotulo?: string;
  className?: string;
}
