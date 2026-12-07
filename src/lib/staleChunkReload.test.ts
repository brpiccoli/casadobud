/** @vitest-environment node */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearStaleChunkReloadFlag,
  isStaleChunkError,
  reloadOnceOnStaleChunk,
} from './staleChunkReload';

function installSessionStorage() {
  const store = new Map<string, string>();
  const sessionStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
  vi.stubGlobal('sessionStorage', sessionStorage);
  return sessionStorage;
}

describe('isStaleChunkError', () => {
  it('detecta falha de dynamic import do Vite', () => {
    expect(
      isStaleChunkError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://casadobud.com.br/assets/ChartsDashboard-Cb-DFukf.js',
        ),
      ),
    ).toBe(true);
  });

  it('detecta MIME text/html quando o SPA fallback mascara 404 de asset', () => {
    expect(
      isStaleChunkError(
        new TypeError(
          'Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html".',
        ),
      ),
    ).toBe(true);
  });

  it('ignora erros comuns de app', () => {
    expect(isStaleChunkError(new Error('Perfil não encontrado'))).toBe(false);
    expect(isStaleChunkError('string')).toBe(false);
  });
});

describe('reloadOnceOnStaleChunk', () => {
  const reload = vi.fn();

  beforeEach(() => {
    installSessionStorage();
    vi.stubGlobal('window', { location: { reload } });
    reload.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('recarrega na primeira falha e não entra em loop na segunda', () => {
    expect(reloadOnceOnStaleChunk()).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);

    expect(reloadOnceOnStaleChunk()).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('permite novo reload após boot bem-sucedido limpar a flag', () => {
    expect(reloadOnceOnStaleChunk()).toBe(true);
    clearStaleChunkReloadFlag();
    expect(reloadOnceOnStaleChunk()).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
