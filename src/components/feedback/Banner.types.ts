import type { ReactNode } from 'react';

export type BannerTone = 'default' | 'danger';

export interface BannerProps {
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
  tone?: BannerTone;
}
