export const backBreadcrumbStyles = {
  root: 'flex flex-wrap items-center text-small',
  link: 'inline-flex items-center gap-1.5 rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3.5',
  separator: 'px-1.5 text-foreground-subtle',
  current: 'text-foreground-subtle',
} as const;
