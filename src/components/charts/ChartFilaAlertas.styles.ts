import { cva } from 'class-variance-authority';

export const chartFilaAlertasStyles = {
  root: 'flex min-h-0 flex-1 flex-col gap-0 overflow-y-auto',
  row: 'flex items-center gap-2.5 py-2.5',
  textBlock: 'min-w-0 flex-1',
  title: 'truncate text-ui-sm font-medium text-foreground',
  detail: 'truncate text-meta text-muted-foreground',
  action:
    'shrink-0 rounded-full border border-border/70 px-3 py-1.5 text-meta text-muted-foreground transition-colors hover:border-border hover:text-foreground',
} as const;

export const alertDotVariants = cva('size-2.5 shrink-0 rounded-full', {
  variants: {
    nivel: {
      vermelho_urgente: 'bg-alert-red ring-2 ring-alert-red/40',
      vermelho: 'bg-alert-red',
      ambar: 'bg-alert-amber',
      azul: 'bg-alert-blue',
      cinza: 'bg-alert-gray',
    },
  },
  defaultVariants: {
    nivel: 'cinza',
  },
});
