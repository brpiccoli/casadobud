export const removeAthleteDialogStyles = {
  content:
    'block max-w-[calc(100%-2rem)] gap-0 rounded-[22px] px-7 pt-6.5 pb-6 shadow-overlay sm:max-w-120',
  header: 'flex items-start justify-between gap-4',
  title: 'font-heading text-2xl leading-normal text-foreground',
  close:
    'flex size-8.5 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 [&_svg]:size-4.5',
  body: 'pt-3 text-ui leading-[22px] text-muted-foreground',
  footer: 'flex flex-wrap justify-end gap-2.5 pt-5.5',
} as const;
