export const participantViewStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[960px] flex-col gap-5 px-4 pt-8 pb-10 @xl/main:px-6',
  breadcrumb: 'text-meta text-muted-foreground',
  title: 'font-heading text-title text-foreground',
  meta: 'text-ui-sm text-muted-foreground',
  grid: 'grid gap-4 @3xl/main:grid-cols-2',
  card: 'rounded-xl border border-border bg-card/70 p-4',
  cardTitle: 'mb-2 text-ui font-medium text-foreground',
} as const;
