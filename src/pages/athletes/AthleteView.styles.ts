import { cva } from 'class-variance-authority';

export const athleteViewStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[1180px] flex-col gap-5 px-4 pt-8 pb-10 @xl/main:px-6 @3xl/main:px-8 @3xl/main:pt-10',
  header: 'flex flex-wrap items-center justify-between gap-4',
  titleBlock: 'flex flex-col gap-2.5',
  title: 'font-heading text-title text-foreground',
  chips: 'flex flex-wrap gap-2',
  actions: 'flex flex-wrap items-center gap-2.5',
  grid: 'grid gap-4 @3xl/main:grid-cols-12',
  timeline: '@3xl/main:col-span-8',
  radar: '@3xl/main:col-span-4',
  checkins: '@3xl/main:col-span-7',
  interventions: '@3xl/main:col-span-5',
  cta: 'gap-2 px-4.5',
  errorWrap: 'flex flex-col gap-4',
} as const;

export const athleteChipVariants = cva(
  'inline-flex items-center rounded-full border px-3.25 py-1.75 text-small whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'border-border-strong text-muted-foreground',
        accent: 'border-mint/50 bg-mint/8 text-mint-ink',
        warning: 'border-alert-amber/50 bg-alert-amber/8 text-alert-amber',
        danger: 'border-alert-red/50 bg-alert-red/8 text-alert-red',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);
