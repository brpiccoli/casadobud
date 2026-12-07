import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';

import {
  canAutoReloadStaleChunk,
  isStaleChunkError,
  reloadOnceOnStaleChunk,
} from '@/lib/staleChunkReload';

export function RouteChunkError() {
  const error = useRouteError();
  const stale = isStaleChunkError(error);
  const autoReload = stale && canAutoReloadStaleChunk();

  useEffect(() => {
    if (autoReload) {
      reloadOnceOnStaleChunk();
    }
  }, [autoReload]);

  if (stale && autoReload) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-center">
        <p className="text-sm text-muted-foreground">Atualizando a aplicação…</p>
      </main>
    );
  }

  if (stale) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-center">
        <div className="space-y-3">
          <h1 className="text-lg font-medium">Nova versão disponível</h1>
          <p className="text-sm text-muted-foreground">Recarregue a página para continuar.</p>
          <button
            type="button"
            className="text-sm underline underline-offset-4"
            onClick={() => window.location.reload()}
          >
            Recarregar
          </button>
        </div>
      </main>
    );
  }

  if (isRouteErrorResponse(error)) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-center">
        <div className="space-y-2">
          <h1 className="text-lg font-medium">{error.status}</h1>
          <p className="text-sm text-muted-foreground">{error.statusText}</p>
        </div>
      </main>
    );
  }

  const message = error instanceof Error ? error.message : 'Erro inesperado';

  return (
    <main className="flex min-h-dvh items-center justify-center p-6 text-center">
      <div className="space-y-2">
        <h1 className="text-lg font-medium">Algo deu errado</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </main>
  );
}
