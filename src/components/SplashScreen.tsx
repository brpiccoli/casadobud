import { BudWordmark } from '@/components/brand/BudWordmark';
import { useVocabulary } from '@/contexts/VocabularyContext';

import { splashScreenStyles as styles } from './SplashScreen.styles';
import type { SplashScreenProps } from './SplashScreen.types';

export function SplashScreen({ title, subtitle }: SplashScreenProps) {
  const { t } = useVocabulary();
  const resolvedSubtitle =
    subtitle ?? `o cuidado do ${t('conjunto') === 'elenco' ? 'seu elenco' : t('conjunto')}, em um só lugar`;

  return (
    <div className={styles.root} role="status" aria-live="polite">
      <div className={styles.glowTop} aria-hidden />
      <div className={styles.glowBottom} aria-hidden />
      <div className={styles.content}>
        <BudWordmark size="xl" />
        {title ? <p className={styles.title}>{title}</p> : null}
        <p className={styles.subtitle}>{resolvedSubtitle}</p>
      </div>
    </div>
  );
}
