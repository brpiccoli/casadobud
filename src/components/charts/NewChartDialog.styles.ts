export const newChartDialogStyles = {
  content:
    'max-h-[calc(100vh-2rem)] gap-5 overflow-y-auto rounded-3xl p-7 sm:max-w-195 sm:overflow-hidden',
  header: 'gap-1.5 pr-9',
  title: 'font-heading text-headline text-foreground',
  description: 'text-ui text-muted-foreground',
  grid: 'grid grid-cols-2 gap-3 sm:grid-cols-3',
  card: 'flex h-full min-h-0 flex-col items-start gap-2.5 rounded-2xl border border-border bg-field p-3.5 text-left transition-colors hover:border-border-strong disabled:pointer-events-none disabled:opacity-60',
  budCard:
    'flex h-full min-h-0 flex-col items-start gap-2.5 rounded-2xl border border-mint/50 bg-mint/6 p-3.5 text-left transition-colors hover:bg-mint/10 disabled:pointer-events-none disabled:opacity-60',
  preview: 'relative flex h-16 w-full shrink-0 items-center justify-center overflow-hidden',
  kpiValue: 'font-heading text-[34px] leading-none text-foreground',
  budPreview: 'flex h-16 w-full shrink-0 items-center justify-center text-mint-ink',
  budIcon: 'size-8.5',
  label: 'text-ui font-medium text-foreground',
  budLabel: 'text-ui font-medium text-mint-ink',
  budCopy: 'text-caption leading-[18.75px] text-muted-foreground',
} as const;
