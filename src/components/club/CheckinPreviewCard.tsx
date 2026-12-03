import { Activity } from 'lucide-react';

import { estimateSeconds, itemsLabel } from '@/features/checkins/checkins.utils';

import { prescribeCheckinStyles as styles } from './PrescribeCheckinDialog.styles';
import type { CheckinPreviewCardProps } from './PrescribeCheckinDialog.types';

export function CheckinPreviewCard({ labels }: CheckinPreviewCardProps) {
  const hasItems = labels.length > 0;

  return (
    <div className={styles.previewCard}>
      <span className={styles.previewIcon} aria-hidden>
        <Activity />
      </span>
      <div className={styles.previewText}>
        <p className={styles.previewEyebrow}>
          Check-in de hoje{hasItems ? ` · ${estimateSeconds(labels.length)} seg` : ''}
        </p>
        <p className={hasItems ? styles.previewItems : styles.previewItemsEmpty}>
          {hasItems ? itemsLabel(labels) : 'Escreva os itens para ver como o atleta vai receber'}
        </p>
      </div>
      <span className={styles.previewCounter}>0/{labels.length}</span>
    </div>
  );
}
