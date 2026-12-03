export const dashboardCategorySelectStyles = {
  content: 'w-[240px] gap-px p-1.5',
  list: 'flex max-h-64 flex-col gap-px overflow-y-auto',
  option:
    'flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-ui-sm text-foreground transition-colors hover:bg-accent has-[:focus-visible]:bg-accent',
  divider: 'my-1 h-px bg-border',
  clear:
    'rounded-lg px-3 py-2 text-left text-ui-sm text-mint-ink transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
  empty: 'px-3 py-2 text-ui-sm text-muted-foreground',
} as const;
