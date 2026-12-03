import { cva } from 'class-variance-authority';

export const athleteRevokedPanelStyles = {
  root: 'flex flex-col gap-5',
  header: 'flex flex-wrap items-start justify-between gap-4',
  titleBlock: 'flex flex-col gap-2.5',
  title: 'font-heading text-title text-foreground',
  chips: 'flex flex-wrap gap-2',
  readonly:
    'inline-flex items-center gap-1.5 rounded-full border border-border-strong px-3.25 py-1.75 text-small text-muted-foreground',
  bannerTitle: 'font-medium text-foreground',
  bannerDetail: 'text-muted-foreground',
  layout: 'grid gap-4 @3xl/main:grid-cols-12',
  history: 'flex flex-col gap-3 rounded-xl border border-border bg-card/70 p-4 @3xl/main:col-span-7',
  historyTitle: 'text-micro font-semibold tracking-[0.12em] text-muted-foreground uppercase',
  historyList: 'flex flex-col gap-2',
  historyRow:
    'flex items-start justify-between gap-3 rounded-[12px] border border-border/80 bg-background/40 px-3.5 py-3',
  historyBody: 'flex min-w-0 flex-1 flex-col gap-1',
  historyItemTitle: 'text-ui-sm font-medium text-foreground',
  historyItemDetail: 'text-meta text-muted-foreground',
  historyEmpty: 'text-ui-sm text-muted-foreground',
  summary: 'flex flex-col gap-4 rounded-xl border border-border bg-card/70 p-4 @3xl/main:col-span-5',
  summaryTitle: 'font-heading text-ui text-foreground',
  summarySection: 'flex flex-col gap-2',
  summaryLabel: 'text-micro font-semibold tracking-[0.1em] text-muted-foreground uppercase',
  summaryList: 'flex flex-col gap-2',
  summaryItem: 'flex items-start gap-2 text-ui-sm text-muted-foreground',
  summaryItemKeep: 'text-foreground',
  summaryIconKeep: 'mt-0.5 size-3.5 shrink-0 text-mint-ink',
  summaryIconGone: 'mt-0.5 size-3.5 shrink-0 text-muted-foreground',
  summaryIconCancel: 'mt-0.5 size-3.5 shrink-0 text-alert-red',
} as const;

export const revokedChipVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-3.25 py-1.75 text-small whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'border-border-strong text-muted-foreground',
        danger: 'border-alert-red/55 bg-alert-red/10 text-alert-red',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export const historyStatusVariants = cva(
  'inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-micro',
  {
    variants: {
      tone: {
        vermelho: 'border-alert-red/40 text-alert-red',
        ambar: 'border-alert-amber/40 text-alert-amber',
        azul: 'border-alert-blue/40 text-alert-blue',
        cinza: 'border-border-strong text-muted-foreground',
        neutro: 'border-border-strong text-muted-foreground',
      },
    },
    defaultVariants: { tone: 'neutro' },
  },
);
