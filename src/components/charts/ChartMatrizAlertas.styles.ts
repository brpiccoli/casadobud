import { cva } from 'class-variance-authority';

export const chartMatrizAlertasStyles = {
  root: 'grid gap-1.5',
  cell: 'aspect-square min-h-7 rounded-md border border-border/60',
} as const;

export const alertSeverityVariants = cva(chartMatrizAlertasStyles.cell, {
  variants: {
    severity: {
      red: 'bg-alert-red',
      amber: 'bg-alert-amber',
      blue: 'bg-alert-blue',
      gray: 'bg-alert-gray',
      none: 'bg-muted',
    },
  },
  defaultVariants: {
    severity: 'none',
  },
});
