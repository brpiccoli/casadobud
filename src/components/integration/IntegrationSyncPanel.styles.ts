export const integrationSyncPanelStyles = {
  root: 'rounded-xl border border-border bg-card/70 p-4',
  title: 'mb-2 text-ui font-medium text-foreground',
  list: 'flex flex-col gap-2',
  row: 'flex flex-col gap-0.5 rounded-lg border border-border/60 bg-background/40 px-3 py-2',
  rowTitle: 'text-ui-sm font-medium text-foreground',
  meta: 'text-meta text-muted-foreground',
  blocker: 'text-meta text-amber-700 dark:text-amber-400',
  chip: 'inline-flex w-fit rounded-md bg-muted px-2 py-0.5 text-meta text-muted-foreground',
  syncBlock: 'mt-3 flex flex-col gap-1 border-t border-border/50 pt-3',
} as const;
