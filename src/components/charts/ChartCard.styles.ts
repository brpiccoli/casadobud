import { cva } from 'class-variance-authority';

export const chartCardStyles = {
  header: 'flex items-center gap-2.5 px-4.5 pt-4 pb-1.5',
  title: 'min-w-0 flex-1 truncate text-body-lg font-medium text-foreground',
  localPeriod: 'ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-full bg-chip p-0.5',
  localPeriodChip:
    'rounded-full px-2.5 py-1 text-[12px] leading-none text-muted-foreground transition-colors',
  localPeriodChipOn: 'bg-foreground text-background',
  body: 'relative flex min-h-0 flex-1 flex-col overflow-hidden px-4.5 pt-2.5 pb-2',
  plot: 'relative flex min-h-0 min-w-0 flex-1 items-center justify-center',
  footer: 'truncate px-4.5 pt-2 pb-3.5 text-meta text-foreground-subtle',
  footerMeta: 'flex flex-wrap items-center gap-x-2 gap-y-0.5 px-4.5 pt-2 pb-3.5 text-meta text-foreground-subtle',
  footerMetaSep: 'text-border-strong',
  menuTrigger: '-mr-1',
  kpiValue: 'font-heading text-display leading-none text-foreground',
  kpiCaption: 'mt-3 flex items-center gap-1.5 text-meta',
  donutCenter:
    'pointer-events-none absolute inset-0 flex items-center justify-center font-heading text-title text-foreground',
  legend: 'mb-2 flex flex-wrap items-center gap-3 text-meta text-muted-foreground',
  legendItem: 'inline-flex items-center gap-1.5',
  legendDot: 'size-1.5 rounded-full',
  verTodos:
    'mt-1 self-start text-meta text-mint-ink underline-offset-2 hover:underline',
  dragHandle: '-ml-1 touch-none text-muted-foreground hover:text-foreground',
  resizeHandle:
    'absolute right-1.5 bottom-1.5 z-10 size-3.5 cursor-se-resize touch-none rounded-br border-r-[2.5px] border-b-[2.5px] border-foreground-subtle',
  resizeEdgeX: 'absolute top-10 right-0 bottom-6 z-10 w-2 cursor-ew-resize touch-none',
  resizeEdgeY: 'absolute right-6 bottom-0 left-6 z-10 h-2 cursor-ns-resize touch-none',
  scope: 'px-4.5 pb-3 text-meta text-foreground-subtle',
  minSizeHint:
    'pointer-events-none absolute right-5 bottom-5 z-20 rounded-lg border border-border-strong bg-popover px-2.5 py-1.5 text-meta text-muted-foreground shadow-overlay',
  agrupamentoHint: 'inline-flex items-center gap-1.5 text-meta text-mint-ink',
} as const;

export const chartCardFrameVariants = cva(
  'group/chart relative flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground outline-none focus-visible:ring-3 focus-visible:ring-mint/20',
  {
    variants: {
      editing: {
        true: 'border-dashed border-border-strong',
        false: 'border-solid border-border has-[[aria-expanded=true]]:border-mint/55',
      },
      highlighted: {
        true: 'border-solid border-mint/55',
        false: '',
      },
      selected: {
        true: '',
        false: '',
      },
      dragging: {
        true: 'border-dashed border-mint/60 shadow-overlay',
        false: '',
      },
      atMinSize: {
        true: 'border-mint/70',
        false: '',
      },
    },
    compoundVariants: [
      {
        editing: true,
        selected: true,
        class: 'border-mint/60',
      },
    ],
    defaultVariants: {
      editing: false,
      highlighted: false,
      selected: false,
      dragging: false,
      atMinSize: false,
    },
  },
);

export const kpiTrendVariants = cva('', {
  variants: {
    trend: {
      up: 'text-mint-ink',
      down: 'text-destructive',
      flat: 'text-foreground-subtle',
    },
  },
});
