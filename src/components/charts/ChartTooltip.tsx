import { chartTooltipStyles as styles } from './ChartTooltip.styles';

export interface ChartTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
}

export interface ChartTooltipContentProps {
  active?: boolean;
  label?: string | number;
  payload?: ChartTooltipPayloadItem[];
}

export function ChartTooltipContent({ active, label, payload }: ChartTooltipContentProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className={styles.root}>
      {label != null ? <p className={styles.label}>{label}</p> : null}
      {payload.map((entry) => (
        <p key={entry.name ?? String(entry.value)} className={styles.value}>
          {entry.name ? `${entry.name}: ` : null}
          {entry.value}
        </p>
      ))}
    </div>
  );
}
