import { Sparkles } from 'lucide-react';

import { ChartVisual } from '@/components/charts/ChartVisual';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tag } from '@/components/ui/tag';
import { CHART_TEMPLATES } from '@/features/charts/charts.templates';

import { newChartDialogStyles as styles } from './NewChartDialog.styles';
import type { NewChartDialogProps } from './NewChartDialog.types';

export function NewChartDialog({
  open,
  creating = false,
  onOpenChange,
  onSelectTemplate,
  onCreateWithBud,
}: NewChartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles.content} showCloseButton>
        <DialogHeader className={styles.header}>
          <DialogTitle className={styles.title}>Novo gráfico</DialogTitle>
          <DialogDescription className={styles.description}>
            Escolha um modelo ou crie com o Bud.
          </DialogDescription>
        </DialogHeader>

        <div className={styles.grid}>
          {CHART_TEMPLATES.map((template) => (
            <button
              key={template.tipo}
              type="button"
              className={styles.card}
              disabled={creating}
              onClick={() => onSelectTemplate(template.tipo)}
            >
              <span className={styles.preview}>
                {template.preview.kind === 'kpi' ? (
                  <span className={styles.kpiValue}>{template.preview.value}</span>
                ) : null}
                {template.preview.kind === 'line' ||
                template.preview.kind === 'bar' ||
                template.preview.kind === 'area' ||
                template.preview.kind === 'donut' ? (
                  <ChartVisual chart={template.preview} showCenter={false} />
                ) : null}
              </span>
              <span className={styles.label}>{template.label}</span>
              <Tag>Pré-definido</Tag>
            </button>
          ))}

          <button
            type="button"
            className={styles.budCard}
            disabled={creating}
            onClick={onCreateWithBud}
          >
            <span className={styles.budPreview}>
              <Sparkles className={styles.budIcon} aria-hidden />
            </span>
            <span className={styles.budLabel}>Criar com o Bud</span>
            <span className={styles.budCopy}>Descreva no chat e ele monta o gráfico com você.</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
