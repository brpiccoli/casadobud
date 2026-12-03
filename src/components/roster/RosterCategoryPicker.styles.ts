import { cva } from 'class-variance-authority';

export const rosterCategoryPickerStyles = {
  cellTrigger:
    'inline-flex h-7.5 items-center gap-1.5 rounded-full border border-border bg-secondary px-2.75 text-[12.5px] text-foreground transition-colors outline-none hover:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/40 aria-expanded:border-border-strong [&_svg]:size-3 [&_svg]:text-muted-foreground',
  barTrigger: 'gap-2 [&_svg:not([class*="size-"])]:size-3.5',
  content: 'w-47 min-w-47 gap-px p-1.5',
  list: 'flex flex-col gap-px',
  divider: 'my-1 h-px bg-border',
  createRow:
    'flex items-center gap-1.5 rounded-lg px-3 py-2 text-left text-ui-sm text-mint-ink transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none [&_svg]:size-3.5',
  createForm: 'flex flex-col gap-1.5 px-1.5 py-1',
  createInput: 'h-8 rounded-lg px-2.5 text-ui-sm',
  createHint: 'px-1 text-meta text-foreground-subtle',
} as const;

export const rosterCategoryOptionVariants = cva(
  'flex items-center justify-between rounded-lg px-3 py-2 text-left text-ui-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none [&_svg]:size-3.5',
  {
    variants: {
      selected: {
        true: 'text-mint-ink',
        false: 'text-foreground',
      },
    },
    defaultVariants: { selected: false },
  },
);
