export const appLayoutStyles = {
  root: 'relative flex h-svh overflow-hidden bg-background',
  main: '@container/main relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto',
  drawer:
    'gap-0 border-sidebar-border bg-sidebar p-0 data-[side=left]:w-[300px] data-[side=left]:max-w-[85vw] data-[side=left]:sm:max-w-[300px]',
  drawerSidebar: 'w-full border-r-0',
  srOnly: 'sr-only',
  testDataBadge:
    'pointer-events-none absolute bottom-3 right-3 z-50 rounded-full border border-border bg-muted/90 px-2.5 py-1 text-[11px] font-medium tracking-wide text-muted-foreground shadow-sm backdrop-blur-sm',
  nonSelectionBanner:
    'border-b border-border bg-muted/40 px-4 py-2 text-center text-ui text-muted-foreground',
} as const;

export const topBarStyles = {
  root: 'sticky top-0 z-20 grid h-14 shrink-0 grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-border bg-background/90 px-3 backdrop-blur-md',
  button: 'text-muted-foreground hover:text-foreground',
  wordmark: 'justify-self-center',
} as const;
