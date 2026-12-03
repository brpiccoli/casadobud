import { cva } from 'class-variance-authority';

export const athleteCardsStyles = {
  card: 'rounded-2xl @3xl/main:h-77.5',
  cardShort: 'rounded-2xl @3xl/main:h-75',
  body: 'flex min-h-56 flex-col gap-2 @3xl/main:min-h-0',
  chartArea: 'min-h-48 flex-1 @3xl/main:min-h-0',
  legend: 'flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-muted-foreground',
  legendItem: 'inline-flex items-center gap-1.5',
  legendLine: 'h-0.5 w-3.5 rounded-full',
  legendDashed: 'h-0 w-3.5 border-t-2 border-dashed',
  legendBand: 'size-2.5 rounded-xs bg-alert-amber/30',
  caption: 'flex items-center justify-between gap-3 text-caption text-foreground-subtle',
  captionHighlight: 'text-alert-blue',
  emptyText: 'text-ui-sm text-muted-foreground',
  tabs: 'flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full bg-chip p-0.75',
  itemChips: 'flex flex-wrap gap-1.5',
  footerRow: 'flex items-center justify-between gap-3 px-4.5 pt-0.5 pb-3.5 text-meta',
  footerCopy: 'min-w-0 truncate text-meta text-foreground-subtle',
  footerLink:
    'inline-flex shrink-0 items-center gap-0.75 text-meta text-mint-ink outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3.25',
  list: 'flex flex-col pt-1',
  row: 'flex items-start gap-3 border-b border-border/70 py-2.25 last:border-b-0',
  rowText: 'flex min-w-0 flex-col gap-0.5',
  rowTitle: 'text-small font-medium text-foreground',
  rowDetail: 'text-meta leading-4.25 text-muted-foreground',
  rowNote: 'text-meta text-muted-foreground italic',
  menuCaption: 'px-2 py-1.5 text-meta text-muted-foreground',
} as const;

export const athleteTabVariants = cva(
  'shrink-0 rounded-full px-3 py-1.25 text-meta whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
  {
    variants: {
      active: {
        true: 'bg-primary font-medium text-primary-foreground',
        false: 'text-muted-foreground hover:text-foreground',
      },
    },
    defaultVariants: { active: false },
  },
);

export const athleteDotVariants = cva('mt-1.25 size-2.5 shrink-0 rounded-full', {
  variants: {
    tone: {
      red: 'bg-alert-red',
      amber: 'bg-alert-amber',
      blue: 'bg-alert-blue',
      gray: 'bg-alert-gray',
    },
  },
  defaultVariants: { tone: 'gray' },
});
