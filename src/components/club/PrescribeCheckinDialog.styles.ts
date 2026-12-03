import { cva } from 'class-variance-authority';

export const prescribeCheckinStyles = {
  content:
    'block max-h-[calc(100vh-2rem)] max-w-[calc(100%-2rem)] gap-0 overflow-y-auto rounded-[22px] px-7 pt-6.5 pb-6 shadow-overlay sm:max-w-160',
  header: 'flex items-start justify-between gap-4',
  headerText: 'flex min-w-0 flex-col gap-1',
  title: 'font-heading text-2xl leading-[1.2] text-foreground',
  description: 'text-ui-sm text-muted-foreground',
  close:
    'flex size-8.5 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 [&_svg]:size-4.5',
  tabs: 'mt-2.5 flex w-fit gap-0.5 rounded-full bg-chip p-1',
  chips: 'flex flex-wrap gap-2',
  label: 'text-overline text-foreground-subtle uppercase',
  twoColumns: 'grid grid-cols-1 gap-x-7 sm:grid-cols-[341fr_213fr]',
  modelCard:
    'mt-3.5 flex items-center gap-3.5 rounded-2xl border border-mint/50 bg-mint/8 px-4 py-3 text-left',
  modelIcon:
    'flex size-10 shrink-0 items-center justify-center rounded-full bg-mint text-mint-foreground [&_svg]:size-4.5',
  modelText: 'flex min-w-0 flex-1 flex-col gap-0.75',
  modelName: 'text-[14.5px] leading-tight font-medium text-foreground',
  modelMeta: 'text-[12.5px] leading-tight text-muted-foreground',
  modelCheck: 'size-4.5 shrink-0 text-mint-ink',
  field: 'flex flex-col',
  input:
    'h-10 w-full rounded-xl border border-border bg-background px-3.5 text-ui-sm text-foreground outline-none placeholder:text-foreground-subtle focus-visible:border-mint/50 focus-visible:ring-3 focus-visible:ring-mint/15',
  inputSpaced:
    'mt-2 h-10 w-full rounded-xl border border-border bg-background px-3.5 text-ui-sm text-foreground outline-none placeholder:text-foreground-subtle focus-visible:border-mint/50 focus-visible:ring-3 focus-visible:ring-mint/15',
  labelSuffix: 'font-medium',
  itemList: 'flex flex-col gap-1.25',
  itemRow:
    'flex h-8.5 items-center gap-2.5 rounded-xl border border-border bg-background px-3 focus-within:border-mint/50 focus-within:ring-3 focus-within:ring-mint/15',
  itemIndex:
    'flex size-4.5 shrink-0 items-center justify-center rounded-[9px] bg-secondary text-[10.5px] text-muted-foreground',
  itemInput:
    'min-w-0 flex-1 bg-transparent text-ui-sm text-foreground outline-none placeholder:text-foreground-subtle',
  itemScale: 'shrink-0 text-[11.5px] text-foreground-subtle',
  itemRemove:
    'flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3.5',
  addItem:
    'inline-flex w-fit items-center gap-1.5 px-0.5 py-1.5 text-small text-mint-ink outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5',
  pill: 'inline-flex h-10.5 group-data-[compact]/form:h-8.5 items-center gap-1.75 rounded-full border border-border bg-secondary px-3.75 text-ui-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:border-border-strong hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 aria-expanded:border-border-strong aria-expanded:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
  pillIcon: 'size-3.5',
  pillChevron: 'size-3.25',
  pillRow: 'flex flex-wrap gap-1.5',
  menu: 'w-auto min-w-44',
  menuList: 'max-h-64 min-w-44',
  menuItem: 'text-ui-sm',
  startPopover: 'w-64 gap-3',
  startLabel: 'text-overline text-foreground-subtle uppercase',
  startDates: 'flex flex-wrap gap-1.5',
  timeInput:
    'h-9 w-full rounded-lg border border-border bg-background px-3 text-ui-sm text-foreground outline-none focus-visible:border-mint/50 focus-visible:ring-3 focus-visible:ring-mint/15',
  pickerPopover: 'w-72 gap-1 p-2',
  pickerList: 'flex max-h-60 flex-col overflow-y-auto',
  pickerRow:
    'flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.75 text-ui-sm text-foreground hover:bg-accent',
  pickerName: 'min-w-0 flex-1 truncate',
  pickerMeta: 'shrink-0 text-meta text-foreground-subtle',
  hint: 'pt-2 text-[12px] text-foreground-subtle group-data-[compact]/form:pt-1.5',
  notice: 'pt-2 text-meta text-muted-foreground',
  error: 'pt-2 text-meta text-destructive',
  retry: 'underline underline-offset-2',
  previewCard:
    'flex items-center gap-3.5 rounded-[18px] border border-border bg-background px-4 py-3.5 group-data-[compact]/form:py-2.75',
  previewIcon:
    'flex size-10 shrink-0 items-center justify-center rounded-full bg-mint text-mint-foreground [&_svg]:size-4.5',
  previewText: 'flex min-w-0 flex-1 flex-col gap-0.75',
  previewEyebrow: 'text-[11.5px] font-semibold tracking-[0.08em] text-mint-ink uppercase',
  previewItems: 'text-[15px] leading-snug font-medium text-foreground',
  previewItemsEmpty: 'text-[15px] leading-snug text-foreground-subtle',
  previewCounter:
    'shrink-0 rounded-full bg-chip px-3.25 py-2 text-small font-semibold text-secondary-foreground',
  footer: 'flex justify-end gap-2.5 pt-5.5 group-data-[compact]/form:pt-4',
} as const;

export const prescribeSectionVariants = cva('flex flex-col', {
  variants: {
    density: {
      normal: 'pt-3.5',
      compact: 'pt-2.5',
    },
  },
  defaultVariants: { density: 'normal' },
});

export const prescribeBodyVariants = cva('', {
  variants: {
    density: {
      normal: 'pt-2',
      compact: 'pt-1.5',
    },
  },
  defaultVariants: { density: 'normal' },
});

export const prescribeTabVariants = cva(
  'rounded-full px-4 py-1.75 text-ui-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
  {
    variants: {
      active: {
        true: 'bg-primary font-medium text-primary-foreground',
        false: 'text-muted-foreground hover:text-foreground',
      },
    },
    defaultVariants: { active: false },
  },
);
