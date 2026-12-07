const CHUNK_RELOAD_KEY = 'casadobud:stale-chunk-reload';

const CHUNK_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /ChunkLoadError/i,
  /MIME type of ["']?text\/html/i,
];

export function isStaleChunkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const haystack = `${error.name} ${error.message}`;
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(haystack));
}

/** Clears the one-shot guard after a successful boot (call from main). */
export function clearStaleChunkReloadFlag(): void {
  try {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
  } catch {
    // sessionStorage may be blocked
  }
}

export function canAutoReloadStaleChunk(): boolean {
  try {
    return sessionStorage.getItem(CHUNK_RELOAD_KEY) !== '1';
  } catch {
    return true;
  }
}

/** Reloads once per tab session when a deploy invalidated hashed Vite chunks. */
export function reloadOnceOnStaleChunk(): boolean {
  if (!canAutoReloadStaleChunk()) return false;
  try {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
  } catch {
    // sessionStorage may be blocked; still attempt a single reload.
  }
  window.location.reload();
  return true;
}

export function installStaleChunkReloadListener(): void {
  clearStaleChunkReloadFlag();
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    reloadOnceOnStaleChunk();
  });
}
