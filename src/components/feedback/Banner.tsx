import { cn } from '@/lib/utils';

import { bannerStyles as styles, bannerVariants } from './Banner.styles';
import type { BannerProps } from './Banner.types';

export function Banner({ children, className, icon, tone = 'default' }: BannerProps) {
  return (
    <div role="status" className={cn(bannerVariants({ tone }), className)}>
      {icon ? (
        <span className={tone === 'danger' ? styles.iconDanger : styles.icon}>{icon}</span>
      ) : null}
      <div className={styles.body}>{children}</div>
    </div>
  );
}
