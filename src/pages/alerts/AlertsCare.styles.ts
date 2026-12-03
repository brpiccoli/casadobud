export const alertsCareStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[880px] flex-col gap-5 px-4 pt-8 pb-10 @xl/main:px-6',
  title: 'font-heading text-title text-foreground',
  subtitle: 'text-ui text-muted-foreground',
  list: 'flex flex-col gap-2',
  row: 'flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card/70 px-4 py-3 text-left transition-colors hover:border-border-strong aria-pressed:border-border-strong aria-pressed:bg-card',
  rowName: 'text-ui-sm font-medium text-foreground',
  rowMeta: 'mt-1 flex flex-wrap items-center gap-2',
  revokedBadge:
    'inline-flex items-center rounded-full border border-alert-red/55 bg-alert-red/10 px-2.5 py-0.5 text-micro text-alert-red',
  detail: 'flex flex-col gap-3 rounded-xl border border-border bg-card/70 p-5',
  detailTitle: 'text-ui-sm font-medium text-foreground',
  actions: 'flex flex-wrap gap-2',
  muted: 'text-meta text-muted-foreground',
} as const;
