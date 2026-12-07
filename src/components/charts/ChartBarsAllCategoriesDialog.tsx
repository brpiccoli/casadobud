import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { chartBarsAllCategoriesDialogStyles as styles } from './ChartBarsAllCategoriesDialog.styles';
import type { ChartBarsAllCategoriesDialogProps } from './ChartBarsAllCategoriesDialog.types';

const valueFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export function ChartBarsAllCategoriesDialog({
  open,
  title,
  points,
  onOpenChange,
}: ChartBarsAllCategoriesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles.content} showCloseButton>
        <DialogHeader className={styles.header}>
          <DialogTitle className={styles.title}>Todas as categorias</DialogTitle>
          <DialogDescription className={styles.description}>
            {title} · {points.length} {points.length === 1 ? 'categoria' : 'categorias'}
          </DialogDescription>
        </DialogHeader>
        <ol className={styles.list}>
          {points.map((point, index) => (
            <li key={`${point.label}-${index}`} className={styles.row}>
              <span className={styles.rank}>{index + 1}</span>
              <span className={styles.label}>{point.label}</span>
              <span className={styles.value}>{valueFormatter.format(point.value)}</span>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
