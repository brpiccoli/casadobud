import { cn } from '@/lib/utils';

import { chartComplianceJanelaStyles as styles } from './ChartComplianceJanela.styles';
import type { ChartComplianceJanelaProps } from './ChartComplianceJanela.types';

const RADIUS = 48;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ChartComplianceJanela({
  percentage,
  pendentesLabel,
  pendentes,
  janelaAviso,
  className,
}: ChartComplianceJanelaProps) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const offset = CIRCUMFERENCE * (1 - clamped / 100);

  return (
    <div className={cn(styles.root, className)}>
      <div className={styles.donutWrap} role="img" aria-label={`${clamped}% concluído`}>
        <svg viewBox="0 0 112 112" className={styles.donutSvg} aria-hidden>
          <circle
            cx="56"
            cy="56"
            r={RADIUS}
            fill="none"
            stroke="var(--chart-5)"
            strokeWidth="10"
          />
          <circle
            cx="56"
            cy="56"
            r={RADIUS}
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
          />
        </svg>
        <span className={styles.donutCenter}>{clamped}%</span>
      </div>
      <div className={styles.side}>
        <p className={styles.pendentesTitle}>{pendentesLabel}</p>
        {pendentes.length === 0 ? (
          <p className={styles.aviso}>Nenhuma janela ativa.</p>
        ) : (
          pendentes.map((item) => (
            <div key={item.id} className={styles.pendingRow}>
              <span className={styles.pendingName}>{item.nome}</span>
              <span className={styles.pendingAtraso}>{item.atrasoLabel}</span>
            </div>
          ))
        )}
        {janelaAviso ? <p className={styles.aviso}>{janelaAviso}</p> : null}
      </div>
    </div>
  );
}
