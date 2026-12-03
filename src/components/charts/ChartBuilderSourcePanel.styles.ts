export const chartBuilderSourcePanelStyles = {
  root: 'flex h-full min-h-0 w-full flex-col border-r border-border bg-sidebar @3xl/main:w-[380px] @3xl/main:shrink-0',
  header: 'flex flex-col items-start gap-2.5 px-5 pt-5.5 pb-3.5',
  headerRow: 'flex w-full items-center justify-between gap-2',
  title: 'font-heading text-subhead text-foreground',
  back: 'text-muted-foreground',
  body: 'flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto border-t border-border px-5 py-4',
  section: 'flex flex-col gap-2',
  sectionLabel: 'text-overline text-foreground-subtle uppercase',
  chips: 'flex flex-wrap gap-2',
  select:
    'flex w-full items-center gap-2.5 rounded-xl border border-border bg-field px-3 py-2.5 text-left outline-none hover:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/40',
  selectIcon:
    'flex size-7 shrink-0 items-center justify-center rounded-full bg-mint/12 text-mint-ink',
  selectText: 'flex min-w-0 flex-1 flex-col',
  selectName: 'truncate text-ui-sm text-foreground',
  selectMeta: 'truncate text-meta text-foreground-subtle',
  selectChevron: 'size-4 shrink-0 text-muted-foreground',
  menu: 'w-[340px] p-1.5',
  menuItem:
    'flex w-full flex-col items-start rounded-lg px-3 py-2 text-left text-ui-sm text-foreground hover:bg-accent',
  menuItemMeta: 'text-meta text-foreground-subtle',
  alternative:
    'w-fit text-left text-meta text-muted-foreground underline-offset-2 hover:text-foreground hover:underline',
  people: 'w-[280px] gap-0 p-0',
  peopleBody: 'flex max-h-[280px] flex-col overflow-y-auto p-1.5',
  peopleRow:
    'flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-ui-sm text-foreground hover:bg-accent',
  peopleMeta: 'ml-auto text-meta text-foreground-subtle',
  empty: 'text-small text-muted-foreground',
  footer: 'flex items-center justify-end gap-2 border-t border-border px-5 py-3.5',
  preset: 'flex items-center gap-3 px-7 text-ui-sm text-foreground',
  presetLabel: 'text-overline text-foreground-subtle uppercase',
  presetToggle: 'inline-flex rounded-full bg-chip p-0.5',
  presetOption: 'rounded-full px-3.5 py-1 text-small text-muted-foreground transition-colors',
  presetOptionOn: 'bg-foreground text-background',
} as const;
