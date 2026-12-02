export const athleteViewStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[1180px] flex-col gap-5 px-4 pt-8 pb-10 @xl/main:px-6 @3xl/main:px-8 @3xl/main:pt-10',
  breadcrumb: 'text-meta text-muted-foreground',
  breadcrumbLink: 'hover:text-foreground',
  header: 'flex flex-wrap items-start justify-between gap-4',
  titleBlock: 'flex flex-col gap-2',
  title: 'font-heading text-title text-foreground',
  meta: 'text-ui-sm text-muted-foreground',
  chips: 'flex flex-wrap gap-2',
  actions: 'flex flex-wrap items-center gap-2',
  grid: 'grid gap-4 @3xl/main:grid-cols-12',
  card: 'rounded-xl border border-border bg-card/70 p-4 @3xl/main:col-span-6',
  cardWide: 'rounded-xl border border-border bg-card/70 p-4 @3xl/main:col-span-12',
  cardTitle: 'mb-3 text-ui font-medium text-foreground',
  muted: 'text-ui-sm text-muted-foreground',
  formGrid: 'grid gap-3 sm:grid-cols-2',
  label: 'flex flex-col gap-1 text-ui-sm text-foreground',
  input:
    'rounded-lg border border-border bg-background px-3 py-2 text-ui-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
  textarea:
    'min-h-24 rounded-lg border border-border bg-background px-3 py-2 text-ui-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
  auditNote: 'mt-2 text-meta text-muted-foreground',
} as const;
