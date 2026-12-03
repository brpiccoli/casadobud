export const sendSmhatDialogStyles = {
  content:
    'block max-w-[calc(100%-2rem)] gap-0 rounded-[22px] px-7 pt-6.5 pb-6 shadow-overlay sm:max-w-160',
  header: 'flex items-start justify-between gap-4',
  headerText: 'flex min-w-0 flex-col gap-1',
  title: 'font-heading text-2xl leading-normal text-foreground',
  description: 'text-ui-sm text-muted-foreground',
  close:
    'flex size-8.5 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 [&_svg]:size-4.5',
  section: 'flex flex-col gap-2 pt-3.5',
  label: 'text-overline text-foreground-subtle uppercase',
  chips: 'flex flex-wrap gap-2',
  customName: 'h-9 max-w-72 rounded-full px-3.75 text-ui-sm',
  row: 'flex flex-wrap gap-x-5 gap-y-0',
  rowDeadline: 'flex min-w-0 flex-[231_1_0] flex-col',
  rowReminders: 'flex min-w-0 flex-[331_1_0] flex-col',
  controls: 'flex flex-wrap gap-2',
  select:
    'inline-flex h-9 items-center gap-1.75 rounded-full border border-border bg-secondary px-3.75 text-ui-sm text-muted-foreground transition-colors outline-none hover:border-border-strong hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-expanded:border-border-strong aria-expanded:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
  selectIcon: 'size-3.5',
  selectChevron: 'size-3.25',
  menu: 'w-auto min-w-44',
  menuItem: 'text-ui-sm',
  preview:
    'flex items-center gap-3.5 rounded-[18px] border border-border bg-background px-4 py-3.5',
  previewIcon:
    'flex size-10 shrink-0 items-center justify-center rounded-full bg-mint text-mint-foreground [&_svg]:size-4.5',
  previewText: 'flex min-w-0 flex-1 flex-col gap-0.75',
  previewKicker: 'text-[11.5px] font-semibold tracking-[0.9px] text-mint-ink uppercase',
  previewTitle: 'text-lead leading-snug font-medium text-foreground',
  previewAction:
    'shrink-0 rounded-full bg-pill px-3.25 py-2 text-small font-semibold text-muted-foreground',
  hint: 'pt-2 text-meta text-foreground-subtle',
  footer: 'flex flex-wrap justify-end gap-2.5 pt-5.5',
} as const;
