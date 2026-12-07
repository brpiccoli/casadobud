export const chatClinicalActionStyles = {
  root: 'mt-3.5 w-full max-w-[580px] rounded-[20px] border border-border bg-card px-[18px] py-4',
  header: 'flex flex-wrap items-center gap-2.5',
  badge:
    'inline-flex items-center rounded-full bg-foreground/8 px-3 py-[5px] text-[10.5px] font-semibold tracking-[0.14em] text-muted-foreground uppercase',
  title: 'min-w-0 flex-1 text-[14.5px] font-medium text-foreground',
  resumo: 'mt-3 font-heading text-[17px] leading-[25.5px] text-foreground',
  preview: 'mt-2.5 text-[15px] leading-[25.5px] text-muted-foreground',
  expiry: 'mt-2 text-[12px] leading-normal text-foreground-subtle',
  actions: 'mt-3 flex flex-wrap items-center gap-3.5',
  expired: 'mt-2 text-[12.5px] text-muted-foreground',
  error: 'mt-2 text-[12.5px] text-destructive',
} as const;
