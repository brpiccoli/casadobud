export const chartComplianceJanelaStyles = {
  root: 'flex h-full min-h-0 items-center gap-4',
  donutWrap: 'relative size-[120px] shrink-0',
  donutSvg: 'size-full -rotate-90',
  donutCenter:
    'pointer-events-none absolute inset-0 flex items-center justify-center font-heading text-[28px] tracking-tight text-foreground',
  side: 'flex min-w-0 flex-1 flex-col gap-1.5',
  pendentesTitle: 'text-meta font-semibold uppercase tracking-wide text-muted-foreground',
  pendingRow: 'flex items-baseline justify-between gap-2 text-ui-sm',
  pendingName: 'truncate text-foreground',
  pendingAtraso: 'shrink-0 text-meta text-muted-foreground',
  aviso: 'mt-1 text-meta leading-snug text-muted-foreground',
} as const;
