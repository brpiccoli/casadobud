export const registerInterventionDialogStyles = {
  content:
    'block max-h-[calc(100vh-2rem)] max-w-[calc(100%-2rem)] gap-0 overflow-y-auto rounded-[22px] px-6.5 pt-6 pb-5.5 shadow-overlay sm:max-w-140',
  header: 'flex items-start justify-between gap-4',
  headerText: 'flex min-w-0 flex-col gap-1',
  title: 'font-heading text-2xl leading-normal text-foreground',
  description: 'text-ui-sm text-muted-foreground',
  close:
    'flex size-8.5 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 [&_svg]:size-4.5',
  section: 'flex flex-col gap-2 pt-3.5',
  label: 'text-overline text-foreground-subtle uppercase',
  chips: 'flex flex-wrap gap-2',
  pill: 'inline-flex h-10.5 items-center gap-1.75 rounded-full border border-border bg-secondary px-3.75 text-ui-sm text-muted-foreground transition-colors outline-none hover:border-border-strong hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 aria-expanded:border-border-strong aria-expanded:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
  pillIcon: 'size-3.5',
  pillChevron: 'size-3.25',
  timeInput:
    'w-14 bg-transparent text-ui-sm text-muted-foreground outline-none [&::-webkit-calendar-picker-indicator]:hidden',
  menu: 'w-auto min-w-44',
  menuItem: 'text-ui-sm',
  noteBox:
    'flex min-h-17.5 flex-col justify-between gap-2 rounded-[14px] border border-border bg-background px-3.5 py-3 focus-within:border-mint/50 focus-within:ring-3 focus-within:ring-mint/15',
  noteInput:
    'min-h-9 w-full resize-none bg-transparent text-ui-sm text-foreground outline-none placeholder:text-foreground-subtle',
  noteCounter: 'self-end text-overline tracking-normal text-foreground-subtle',
  alertToggle: 'flex items-center gap-3 pt-4 text-ui-sm text-foreground',
  passo3: 'mt-4 flex flex-col gap-1 rounded-2xl border border-border px-3.5 pt-3 pb-3.5',
  passo3Header:
    'flex w-full items-center justify-between pb-1.5 text-ui-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
  passo3Title: 'font-medium text-foreground',
  passo3Optional: 'font-normal text-muted-foreground',
  axisRow: 'flex items-center justify-between gap-3 py-0.5 text-ui-sm text-foreground',
  axisPill:
    'inline-flex h-7.5 items-center gap-1.5 rounded-full border border-border bg-secondary px-2.75 text-[12.5px] text-muted-foreground transition-colors outline-none hover:border-border-strong hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 aria-expanded:border-border-strong [&_svg]:size-3',
  passo3Outcome: 'flex flex-col gap-2 pt-2',
  error: 'pt-2 text-meta text-destructive',
  footer: 'flex items-center justify-between gap-3 pt-5.5',
  footerHint: 'text-[11.5px] text-foreground-subtle',
  footerActions: 'flex gap-2.5',
} as const;
