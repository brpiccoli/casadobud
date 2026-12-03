import { cva } from 'class-variance-authority';

export const bannerVariants = cva(
  'flex flex-wrap items-start gap-3 rounded-[14px] border px-4 py-3 text-ui-sm',
  {
    variants: {
      tone: {
        default:
          'border-dashed border-mint/35 bg-mint/5 text-muted-foreground',
        danger:
          'border-solid border-alert-red/55 bg-alert-red/10 text-foreground',
      },
    },
    defaultVariants: { tone: 'default' },
  },
);

export const bannerStyles = {
  icon: 'mt-0.5 size-4 shrink-0 text-mint-ink',
  iconDanger: 'mt-0.5 size-4 shrink-0 text-alert-red',
  body: 'flex min-w-0 flex-1 flex-col gap-1',
  title: 'font-medium text-foreground',
  detail: 'text-muted-foreground',
} as const;
