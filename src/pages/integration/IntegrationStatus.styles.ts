export const integrationStatusStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[960px] flex-col gap-5 px-4 pt-8 pb-10 @xl/main:px-6',
  title: 'font-heading text-title text-foreground',
  subtitle: 'text-ui-sm text-muted-foreground',
  actions: 'flex flex-wrap gap-2',
  log: 'rounded-xl border border-border bg-card/70 p-4',
  logTitle: 'mb-2 text-ui font-medium text-foreground',
  logItem: 'border-b border-border/40 py-2 text-ui-sm last:border-0',
  meta: 'text-meta text-muted-foreground',
} as const;
