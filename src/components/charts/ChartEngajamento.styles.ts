export const chartEngajamentoStyles = {
  root: 'flex h-full min-h-0 flex-col gap-3',
  block: 'flex flex-col gap-0.5',
  value: 'font-heading text-[36px] leading-none tracking-tight text-foreground',
  valueSecondary: 'font-heading text-[26px] leading-none tracking-tight text-foreground',
  caption: 'flex items-center gap-1 text-meta text-muted-foreground',
  sparkWrap: 'mt-auto flex min-h-0 flex-1 flex-col gap-1',
  sparkLabel: 'text-meta text-muted-foreground',
  spark: 'min-h-10 w-full flex-1',
} as const;
