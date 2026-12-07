export const chatThreadStyles = {
  wrap: 'relative flex min-h-0 flex-1 flex-col',
  root: 'flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 pb-10 @xl/main:px-6',
  list: 'mx-auto flex w-full max-w-[720px] flex-col gap-2.5',
  userBlock: 'flex flex-col items-end gap-2 pt-3',
  userAttachments: 'flex max-w-[min(85%,32.5rem)] flex-wrap justify-end gap-1.5',
  user: 'max-w-[min(85%,28.75rem)] rounded-tl-[18px] rounded-tr-[18px] rounded-bl-[18px] rounded-br-[6px] bg-pill px-[18px] py-[13px] text-[14px] leading-[21.7px] text-foreground',
  budGroup: 'flex flex-col gap-2.5',
  budRow: 'flex items-start gap-3',
  avatar:
    'flex size-7 shrink-0 items-center justify-center rounded-[14px] bg-mint/20 font-heading text-[15px] leading-none text-mint-ink',
  avatarSpacer: 'size-7 shrink-0',
  bubble:
    'max-w-[520px] rounded-tl-[6px] rounded-tr-[18px] rounded-bl-[18px] rounded-br-[18px] border border-border bg-card px-4 py-[11px] text-[14.5px] leading-[22px] text-foreground',
  toolDone: 'flex items-center gap-[7px] text-[12.5px] leading-normal text-muted-foreground',
  toolDoneIcon: 'size-[13px] shrink-0 text-muted-foreground',
  alternatives: 'flex flex-wrap gap-2',
  charts: 'mt-1 flex w-full max-w-[620px] flex-col gap-3.5',
  resumo: 'mt-1 w-full max-w-[620px]',
  anexoDisclaimer: 'flex items-center gap-1.5 text-[12px] leading-normal text-foreground-subtle',
  caret: 'ml-0.5 inline-block h-[1em] w-px translate-y-px bg-foreground align-middle animate-caret',
  jump: 'absolute bottom-3 left-1/2 z-10 -translate-x-1/2 shadow-overlay',
  fade: 'pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-10 bg-gradient-to-b from-transparent to-background',
} as const;
