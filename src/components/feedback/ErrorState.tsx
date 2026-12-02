import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { errorStateStyles as styles } from './ErrorState.styles';
import type { ErrorStateProps } from './ErrorState.types';

export function ErrorState({
  title = 'Algo deu errado',
  description = 'Não foi possível carregar. Tente de novo em instantes.',
  onRetry,
  retryLabel = 'Tentar de novo',
  className,
  action,
}: ErrorStateProps) {
  return (
    <div role="alert" className={cn(styles.root, className)}>
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      <div className={styles.action}>
        {action ??
          (onRetry ? (
            <Button variant="ghost" onClick={onRetry}>
              {retryLabel}
            </Button>
          ) : null)}
      </div>
    </div>
  );
}
