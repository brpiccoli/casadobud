import { cva } from 'class-variance-authority';

export const rosterTableStyles = {
  card: 'overflow-hidden rounded-xl border border-border bg-card',
  scroll: 'overflow-x-auto',
  headRow: 'grid h-10.5 items-center px-4',
  headCell: 'text-overline tracking-[1.2px] text-foreground-subtle uppercase',
  cell: 'flex min-w-0 items-center text-ui-sm text-foreground',
  cellMuted: 'text-foreground-subtle',
  cellActions: 'flex items-center justify-end',
  person: 'flex min-w-0 items-center gap-2',
  avatar:
    'flex size-7 shrink-0 items-center justify-center rounded-full bg-mint-soft text-overline tracking-normal text-mint-ink',
  personLink:
    'truncate text-ui-sm font-medium text-foreground outline-none hover:underline focus-visible:underline',
  checkbox:
    'size-4.5 rounded-[5px] border-border-strong data-[state=checked]:border-mint data-[state=checked]:bg-mint data-[state=checked]:text-mint-foreground data-[state=indeterminate]:border-mint data-[state=indeterminate]:bg-mint data-[state=indeterminate]:text-mint-foreground',
  windowCell: 'flex min-w-0 items-center gap-2 text-ui-sm',
  actionTrigger: 'text-muted-foreground hover:text-foreground',
  menu: 'w-42.5 min-w-42.5',
  menuItem: 'px-3 text-ui-sm',
} as const;

export const rosterGridVariants = cva('', {
  variants: {
    columns: {
      club: 'min-w-215 grid-cols-[34px_minmax(0,215fr)_minmax(0,144fr)_minmax(0,115fr)_minmax(0,122fr)_minmax(0,187fr)_minmax(0,165fr)_44px]',
      base: 'min-w-160 grid-cols-[34px_minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_44px]',
    },
  },
  defaultVariants: { columns: 'club' },
});

export const rosterRowVariants = cva(
  'grid h-12 items-center border-t border-border px-4 transition-colors',
  {
    variants: {
      selected: {
        true: 'bg-mint/7',
        false: 'hover:bg-accent',
      },
    },
    defaultVariants: { selected: false },
  },
);

export const rosterWindowDotVariants = cva('size-2 shrink-0 rounded-sm', {
  variants: {
    state: {
      pendente: 'bg-alert-amber',
      concluida: 'bg-mint',
      vencida: 'bg-alert-red',
      nenhuma: 'bg-transparent',
    },
  },
  defaultVariants: { state: 'nenhuma' },
});

export const rosterWindowLabelVariants = cva('truncate', {
  variants: {
    state: {
      pendente: 'text-muted-foreground',
      concluida: 'text-foreground',
      vencida: 'text-foreground',
      nenhuma: 'text-foreground-subtle',
    },
  },
  defaultVariants: { state: 'nenhuma' },
});
