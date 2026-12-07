export const chartBarsAllCategoriesDialogStyles = {
  content: 'gap-4 sm:max-w-md',
  header: 'gap-1.5 pr-8',
  title: 'font-heading text-subhead text-foreground',
  description: 'text-ui text-muted-foreground',
  list: 'flex max-h-[min(420px,60vh)] flex-col gap-1 overflow-y-auto',
  row: 'flex items-center gap-3 rounded-xl px-2.5 py-2 text-ui-sm',
  rank: 'w-6 shrink-0 text-meta text-foreground-subtle tabular-nums',
  label: 'min-w-0 flex-1 truncate text-foreground',
  value: 'shrink-0 tabular-nums text-muted-foreground',
} as const;
