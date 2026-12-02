import { Plus } from 'lucide-react';

import { cn } from '@/lib/utils';

import { alertSeverityVariants } from './ChartMatrizAlertas.styles';
import { chartSemaforoBemestarStyles as styles } from './ChartSemaforoBemestar.styles';
import type { ChartSemaforoBemestarProps } from './ChartSemaforoBemestar.types';

export function ChartSemaforoBemestar({
  dayLabels,
  rows,
  prescribeLabel = 'Prescrever check-in',
  onPrescribe,
  className,
}: ChartSemaforoBemestarProps) {
  if (rows.length === 0) {
    return (
      <div className={cn(styles.root, className)}>
        <p className={styles.empty}>Prescreva check-ins para acompanhar bem-estar contínuo.</p>
        {onPrescribe ? (
          <button type="button" className={styles.prescribe} onClick={onPrescribe}>
            <Plus className="size-3.5" aria-hidden />
            {prescribeLabel}
          </button>
        ) : null}
      </div>
    );
  }

  const columns = `80px repeat(${dayLabels.length}, minmax(0, 1fr)) 76px`;

  return (
    <div className={cn(styles.root, className)}>
      <div className={styles.header} style={{ gridTemplateColumns: columns }}>
        <span />
        {dayLabels.map((day) => (
          <span key={day} className={styles.dayLabel}>
            {day}
          </span>
        ))}
        <span />
      </div>
      {rows.map((row) => (
        <div key={row.id} className={styles.row} style={{ gridTemplateColumns: columns }}>
          <span className={styles.name}>{row.nome}</span>
          {row.cells.map((severity, index) => (
            <span
              key={`${row.id}-${index}`}
              className={cn(styles.cell, alertSeverityVariants({ severity }))}
              aria-label={`${row.nome} · ${dayLabels[index] ?? index}`}
            />
          ))}
          {row.tag ? <span className={styles.tag}>{row.tag}</span> : <span />}
        </div>
      ))}
      {onPrescribe ? (
        <button
          type="button"
          className={styles.prescribe}
          onClick={(event) => {
            event.stopPropagation();
            onPrescribe();
          }}
        >
          <Plus className="size-3.5" aria-hidden />
          {prescribeLabel}
        </button>
      ) : null}
    </div>
  );
}
