import { cn } from '@/lib/utils';

import { bannerStyles as styles } from './Banner.styles';
import type { BannerProps } from './Banner.types';

export function Banner({ children, className, icon }: BannerProps) {
  return (
    <div role="status" className={cn(styles.root, className)}>
      {icon ? <span className={styles.icon}>{icon}</span> : null}
      {children}
    </div>
  );
}
