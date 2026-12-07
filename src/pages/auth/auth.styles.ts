export const authPageStyles = {
  form: 'flex flex-col gap-4',
  fields: 'flex flex-col gap-4',
  errorBanner:
    'flex items-start gap-2.5 rounded-[13px] border border-destructive/35 bg-destructive/10 px-3.5 py-3 text-[13px] text-destructive',
  errorIcon: 'mt-0.5 size-4 shrink-0 text-destructive',
  forgotLinkRow: '-mt-1 flex justify-end',
  link: 'text-[13px] text-mint-ink transition-opacity hover:opacity-80 focus-visible:underline focus-visible:outline-none',
  footerLink: 'font-medium text-mint-ink transition-opacity hover:opacity-80',
  submit: 'w-full',
  secondaryAction: 'w-full text-muted-foreground',
  sentIconWrap:
    'mx-auto flex size-16 items-center justify-center rounded-[32px] bg-mint/12 text-mint-ink',
  sentText: 'text-center text-[13.5px] leading-[21.6px] text-muted-foreground',
  sentEmail: 'font-medium text-foreground',
  resendRow: 'text-center text-[13px] text-mint-ink',
  resendButton: 'text-mint-ink transition-opacity hover:opacity-80 disabled:opacity-50',
  appVersion:
    'pointer-events-none fixed right-3 bottom-3 z-10 select-none font-mono text-[11px] leading-none tracking-wide text-foreground-subtle/70 sm:right-4 sm:bottom-4',
} as const;
