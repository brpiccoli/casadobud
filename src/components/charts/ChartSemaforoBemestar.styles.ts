export const chartSemaforoBemestarStyles = {
  root: 'flex h-full min-h-0 flex-col gap-3',
  header: 'grid items-center gap-1',
  dayLabel: 'text-center text-meta text-muted-foreground',
  row: 'grid items-center gap-1',
  name: 'truncate text-ui-sm text-foreground',
  tag: 'justify-self-end rounded-full bg-muted px-2 py-0.5 text-meta text-muted-foreground',
  cell: 'mx-auto size-4 rounded-md',
  prescribe:
    'inline-flex items-center gap-1.5 text-ui-sm text-mint transition-opacity hover:opacity-80',
  empty: 'text-ui-sm text-muted-foreground',
} as const;
