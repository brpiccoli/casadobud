export const rastreioOpcionalStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[640px] flex-col gap-5 px-4 pt-8 pb-10 @xl/main:px-6',
  title: 'font-heading text-title text-foreground',
  subtitle: 'text-ui text-muted-foreground',
  form: 'flex flex-col gap-4 rounded-xl border border-border bg-card/70 p-5',
  label: 'flex flex-col gap-1.5 text-ui-sm text-foreground',
  input:
    'rounded-lg border border-border bg-background px-3 py-2 text-ui-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
  actions: 'flex flex-wrap gap-2',
  hint: 'text-meta text-muted-foreground',
} as const;
