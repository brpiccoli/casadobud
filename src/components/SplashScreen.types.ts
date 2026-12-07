export type SplashScreenVariant = 'default' | 'reconnect' | 'offline';

export interface SplashScreenProps {
  title?: string;
  subtitle?: string;
  /** Visual state from Figma 8:7 / 8:24. */
  variant?: SplashScreenVariant;
}
