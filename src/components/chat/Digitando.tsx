import { cn } from '@/lib/utils';

import { DIGITANDO_DOT_DELAYS_MS, digitandoStyles as styles } from './Digitando.styles';
import type { DigitandoProps } from './Digitando.types';

export function Digitando({
  variant = 'sozinho',
  rotulo = 'Montando o gráfico',
  className,
}: DigitandoProps) {
  const showLabel = variant === 'com_rotulo';

  return (
    <div
      className={cn(styles.root, className)}
      role="status"
      aria-live="polite"
      aria-label={showLabel ? rotulo : 'Bud está digitando'}
    >
      <div className={styles.bubble} aria-hidden>
        <span className={styles.dots}>
          {DIGITANDO_DOT_DELAYS_MS.map((delay) => (
            <span
              key={delay}
              className={styles.dot}
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      </div>
      {showLabel ? <span className={styles.rotulo}>{rotulo}</span> : null}
    </div>
  );
}
