export const chatThreadStyles = {
  wrap: 'relative flex min-h-0 flex-1 flex-col',
  root: 'flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 @xl/main:px-6',
  list: 'mx-auto flex w-full max-w-[800px] flex-col gap-6',
  userBlock: 'flex flex-col items-end gap-2',
  userAttachments: 'flex max-w-[min(85%,32.5rem)] flex-wrap justify-end gap-1.5',
  user: 'max-w-[min(85%,32.5rem)] rounded-panel rounded-br-[6px] bg-pill px-4.5 py-3 text-message text-foreground',
  bud: 'flex max-w-[640px] flex-col items-start',
  budLead: 'font-heading text-subhead text-foreground',
  budBody: 'mt-2.5 text-message text-muted-foreground',
  charts: 'mt-3.5 flex w-full flex-col gap-3.5',
  caret: 'ml-0.5 inline-block h-[1em] w-px translate-y-px bg-foreground align-middle animate-caret',
  jump: 'absolute bottom-3 left-1/2 z-10 -translate-x-1/2 shadow-overlay',
} as const;
