export const splashScreenStyles = {
  root: 'relative flex min-h-svh items-center justify-center overflow-hidden bg-background',
  glowTop:
    'pointer-events-none absolute -top-[22vh] -right-[12vw] size-[47vw] max-h-[680px] max-w-[680px] rounded-full bg-glow/40 blur-[120px]',
  glowBottom:
    'pointer-events-none absolute -bottom-[26vh] -left-[12vw] size-[47vw] max-h-[680px] max-w-[680px] rounded-full bg-taupe/15 blur-[120px]',
  content: 'relative flex flex-col items-center gap-3 text-center animate-in fade-in duration-700',
  title: 'font-heading text-xl text-foreground',
  subtitle: 'text-base text-foreground-subtle',
  reconnectBlock: 'mt-8 flex flex-col items-center gap-3.5',
  reconnectSpinner: 'size-[34px] animate-spin text-mint',
  reconnectTitle: 'text-[15px] text-muted-foreground',
  reconnectSubtitle: 'text-[13px] text-foreground-subtle',
  dots: 'absolute bottom-[12vh] flex items-center gap-2.5',
  dot: 'size-[7px] rounded-[3.5px] bg-foreground-subtle',
  dotActive: 'size-[7px] rounded-[3.5px] bg-mint',
} as const;
