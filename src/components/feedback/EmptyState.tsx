import { cn } from '@/lib/utils';

import { emptyStateStyles as styles } from './EmptyState.styles';
import type { EmptyStateProps } from './EmptyState.types';

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn(styles.root, className)}>
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
