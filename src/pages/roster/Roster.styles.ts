export const rosterPageStyles = {
  root: 'mx-auto flex min-h-full w-full max-w-[1180px] flex-col px-4 pt-8 pb-8 @xl/main:px-6 @3xl/main:px-10 @3xl/main:pt-8.5',
  header: 'flex flex-wrap items-end justify-between gap-x-4 gap-y-4 pb-5.5',
  titleBlock: 'flex max-w-150 flex-col gap-1.5',
  title: 'font-heading text-title text-foreground',
  description: 'text-ui leading-5 text-muted-foreground',
  actions: 'flex flex-wrap items-center gap-2.5',
  filters: 'flex flex-wrap items-center gap-3.5 pb-4',
  searchWrap: 'relative w-54 max-w-full',
  searchIcon:
    'pointer-events-none absolute top-1/2 left-3 size-3.75 -translate-y-1/2 text-foreground-subtle',
  searchInput: 'h-9.5 rounded-lg bg-card pr-3 pl-9.5 text-ui',
  chips: 'flex flex-wrap gap-2',
  footer:
    'flex flex-wrap items-start justify-between gap-x-6 gap-y-1 py-3.5 text-[12.5px] text-foreground-subtle',
  loading: 'flex flex-col gap-2',
  empty: 'mt-8',
} as const;
