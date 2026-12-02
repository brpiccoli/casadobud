export const alertsCareStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[880px] flex-col gap-5 px-4 pt-8 pb-10 @xl/main:px-6',
  title: 'font-heading text-title text-foreground',
  subtitle: 'text-ui text-muted-foreground',
  list: 'flex flex-col gap-2',
  row: 'flex items-center justify-between gap-3 rounded-xl border border-border bg-card/70 px-4 py-3',
  form: 'flex flex-col gap-3 rounded-xl border border-border bg-card/70 p-5',
  label: 'flex flex-col gap-1.5 text-ui-sm text-foreground',
  input:
    'rounded-lg border border-border bg-background px-3 py-2 text-ui-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
  actions: 'flex flex-wrap gap-2',
  muted: 'text-meta text-muted-foreground',
} as const;
