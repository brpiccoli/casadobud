export const chartCardDensePeriodStyles = {
  root: 'inline-flex shrink-0 items-center gap-0.5 rounded-full bg-muted/80 p-0.75',
  option:
    'rounded-full px-3 py-1.25 text-[12.5px] text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-mint/30',
  active: 'bg-foreground text-background font-medium hover:text-background',
} as const;
