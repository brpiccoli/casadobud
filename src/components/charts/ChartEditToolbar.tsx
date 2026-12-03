import { Move, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { chartEditToolbarStyles as styles } from './ChartEditToolbar.styles';
import type { ChartEditToolbarProps } from './ChartCard.types';

export function ChartEditToolbar({ disabled, onDelete, onFinish }: ChartEditToolbarProps) {
  return (
    <div className={styles.root}>
      <div className={styles.bar} role="toolbar" aria-label="Ferramentas de layout">
        <span className={styles.move} aria-hidden>
          <Move className="size-4" />
        </span>
        <Button
          variant="quiet"
          size="icon"
          className={styles.danger}
          disabled={disabled}
          aria-label="Excluir gráfico"
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
        <span className={styles.divider} aria-hidden />
        <Button size="sm" onClick={onFinish}>
          Concluir edição
        </Button>
      </div>
    </div>
  );
}
