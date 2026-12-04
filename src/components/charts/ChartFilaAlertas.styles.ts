import { cva } from 'class-variance-authority';

export const chartFilaAlertasStyles = {
  root: 'flex min-h-0 flex-1 flex-col gap-0 overflow-y-auto',
  row: 'flex items-start gap-2.5 py-2.5',
  textBlock: 'min-w-0 flex-1',
  titleRow: 'flex min-w-0 flex-wrap items-center gap-1.5',
  title: 'truncate text-ui-sm font-medium text-foreground',
  chip: 'inline-flex shrink-0 rounded-full bg-alert-red/15 px-2 py-0.5 text-meta font-medium text-alert-red',
  detail: 'mt-0.5 text-meta text-muted-foreground',
  metaRow: 'mt-1 flex flex-wrap items-center gap-x-2 gap-y-1',
  meta: 'text-meta text-muted-foreground',
  whyTrigger:
    'text-meta text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline',
  action:
    'shrink-0 rounded-full border border-border/70 px-3 py-1.5 text-meta text-muted-foreground transition-colors hover:border-border hover:text-foreground',
  whyTitle: 'text-ui-sm font-medium text-foreground',
  whyBody: 'text-meta text-muted-foreground',
  whyFoot: 'border-t border-border/60 pt-2 text-meta text-muted-foreground',
} as const;

export const alertDotVariants = cva('mt-1.5 size-2.5 shrink-0 rounded-full', {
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
