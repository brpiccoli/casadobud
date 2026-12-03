export const rosterActionBarStyles = {
  root: 'sticky bottom-6 z-20 mt-auto flex w-fit max-w-full flex-wrap items-center gap-2.5 self-center rounded-full border border-border-strong bg-popover py-2 pr-2 pl-5 text-popover-foreground shadow-overlay',
  count: 'text-ui-sm font-medium text-foreground',
  separator: 'text-ui-sm text-foreground-subtle',
  action: 'gap-2 [&_svg:not([class*="size-"])]:size-3.75',
} as const;
