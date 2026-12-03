import { cva } from 'class-variance-authority';

export const chartRetratoGrupoStyles = {
  root: 'flex min-h-0 flex-1 flex-col justify-center gap-2.5',
  row: 'grid grid-cols-[92px_1fr_56px_14px] items-center gap-2',
  label: 'truncate text-ui-sm text-foreground',
  track: 'h-2.5 overflow-hidden rounded-sm bg-muted',
  fill: 'h-full rounded-sm bg-chart-1',
  value: 'text-right text-ui-sm tabular-nums text-muted-foreground',
  suppressed: 'text-meta italic text-muted-foreground',
} as const;

export const retratoTrendVariants = cva('size-2.5 justify-self-end', {
  variants: {
    trend: {
      up: 'text-alert-red',
      down: 'text-mint',
      flat: 'text-muted-foreground',
      suppressed: 'text-transparent',
    },
  },
  defaultVariants: {
    trend: 'flat',
  },
});
