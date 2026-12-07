export const digitandoStyles = {
  root: 'inline-flex items-center gap-[7px]',
  bubble:
    'inline-flex h-10 items-center gap-[5px] rounded-bl-[18px] rounded-br-[18px] rounded-tl-[6px] rounded-tr-[18px] border border-border bg-card px-4 py-3.5',
  dots: 'inline-flex items-center gap-[5px]',
  dot: 'digitando-dot size-[7px] rounded-[3.5px] bg-mint',
  rotulo: 'text-[12.5px] leading-normal text-muted-foreground',
} as const;

export const DIGITANDO_DOT_DELAYS_MS = [0, 150, 300] as const;
