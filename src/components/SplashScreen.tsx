import reconnectSpinnerUrl from '@/assets/auth/reconnect-spinner.svg';
import { BudWordmark } from '@/components/brand/BudWordmark';
import { useVocabulary } from '@/contexts/VocabularyContext';

import { splashScreenStyles as styles } from './SplashScreen.styles';
import type { SplashScreenProps } from './SplashScreen.types';

function conjuntoPhrase(conjunto: string): string {
  return conjunto === 'elenco' ? 'seu elenco' : conjunto;
}

export function SplashScreen({ title, subtitle, variant = 'default' }: SplashScreenProps) {
  const { t } = useVocabulary();
  const conjunto = conjuntoPhrase(t('conjunto'));

  if (variant === 'reconnect') {
    return (
      <div className={styles.root} role="status" aria-live="polite">
        <div className={styles.glowTop} aria-hidden />
        <div className={styles.glowBottom} aria-hidden />
        <div className={styles.content}>
          <BudWordmark size="xl" />
          <div className={styles.reconnectBlock}>
            <img
              src={reconnectSpinnerUrl}
              alt=""
              aria-hidden
              className={styles.reconnectSpinner}
            />
            <p className={styles.reconnectTitle}>{title ?? `Reconectando ao ${conjunto}`}</p>
            <p className={styles.reconnectSubtitle}>
              {subtitle ?? 'Suas conversas e gráficos continuam de onde pararam.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'offline') {
    return (
      <div className={styles.root} role="status" aria-live="polite">
        <div className={styles.glowTop} aria-hidden />
        <div className={styles.glowBottom} aria-hidden />
        <div className={styles.content}>
          <BudWordmark size="xl" />
          <p className={styles.title}>{title ?? 'Sem conexão. Tentando de novo…'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.root} role="status" aria-live="polite">
      <div className={styles.glowTop} aria-hidden />
      <div className={styles.glowBottom} aria-hidden />
      <div className={styles.content}>
        <BudWordmark size="xl" />
        {title ? <p className={styles.title}>{title}</p> : null}
        <p className={styles.subtitle}>
          {subtitle ?? `o cuidado do ${conjunto}, em um só lugar`}
        </p>
      </div>
      <div className={styles.dots} aria-hidden>
        <span className={styles.dotActive} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </div>
    </div>
  );
}
