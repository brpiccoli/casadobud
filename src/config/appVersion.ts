/** Build-time values injected by Vite (`vite.config.ts`). */
declare const __APP_VERSION__: string;
declare const __APP_COMMIT__: string;

export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';
export const APP_COMMIT = typeof __APP_COMMIT__ === 'string' ? __APP_COMMIT__ : 'local';

/** Compact label for deploy checks (e.g. `v0.0.0 · aceedc2`). */
export const APP_VERSION_LABEL = `v${APP_VERSION} · ${APP_COMMIT}`;
