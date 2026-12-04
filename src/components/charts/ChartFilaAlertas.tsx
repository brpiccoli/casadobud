import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ALERTA_WHY_NEVER_SILENCE, ALERTA_WHY_TITLE } from '@/features/scores';
import { cn } from '@/lib/utils';

import { alertDotVariants, chartFilaAlertasStyles as styles } from './ChartFilaAlertas.styles';
import type { ChartFilaAlertasProps } from './ChartFilaAlertas.types';

export function ChartFilaAlertas({ items, onOpen, className }: ChartFilaAlertasProps) {
  if (items.length === 0) {
    return (
      <p className={cn('text-ui-sm text-muted-foreground', className)}>
        Nenhum alerta aberto. Bom sinal.
      </p>
    );
  }

  return (
    <ul className={cn(styles.root, className)}>
      {items.map((item) => (
        <li key={item.id} className={styles.row}>
          <span className={alertDotVariants({ nivel: item.nivel })} aria-hidden />
          <div className={styles.textBlock}>
            <div className={styles.titleRow}>
              <p className={styles.title}>{item.titulo}</p>
              {item.reabertoChip ? <span className={styles.chip}>{item.reabertoChip}</span> : null}
            </div>
            <p className={styles.detail}>
              {item.detalhe}
              {item.slaLabel ? ` · ${item.slaLabel}` : null}
            </p>
            <div className={styles.metaRow}>
              {item.deteccoesLabel ? <span className={styles.meta}>{item.deteccoesLabel}</span> : null}
              {item.why ? (
                <Popover>
                  <PopoverTrigger className={styles.whyTrigger}>{ALERTA_WHY_TITLE}</PopoverTrigger>
                  <PopoverContent align="start" className="w-80">
                    <p className={styles.whyTitle}>{ALERTA_WHY_TITLE}</p>
                    <p className={styles.whyBody}>{item.why.motivoTexto}</p>
                    {item.why.encerramentoAnterior ? (
                      <p className={styles.whyBody}>
                        Encerrado em {item.why.encerramentoAnterior.dataLabel} ·{' '}
                        {item.why.encerramentoAnterior.forma}
                      </p>
                    ) : null}
                    <p className={styles.whyFoot}>{ALERTA_WHY_NEVER_SILENCE}</p>
                  </PopoverContent>
                </Popover>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            className={styles.action}
            onClick={(event) => {
              event.stopPropagation();
              onOpen?.(item);
            }}
          >
            {item.actionLabel}
          </button>
        </li>
      ))}
    </ul>
  );
}
