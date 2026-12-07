export const chartBuilderAxisFieldsStyles = {
  /** mt-6 = ≥24px entre o último grupo de filtros e o divisor (#32). */
  section: 'mt-6 flex flex-col gap-3 border-t border-border pt-6',
  sectionHeader: 'flex flex-wrap items-baseline gap-x-3 gap-y-1',
  sectionTitle: 'text-overline text-foreground-subtle uppercase',
  sectionHelp: 'text-[11.5px] leading-normal text-foreground-subtle',
  root: 'flex flex-wrap items-start gap-3',
  field: 'flex min-w-0 flex-1 basis-40 flex-col gap-1.5',
  label: 'text-[12px] leading-normal text-muted-foreground',
  input: 'h-10 text-ui-sm',
  error: 'text-small text-destructive',
} as const;
