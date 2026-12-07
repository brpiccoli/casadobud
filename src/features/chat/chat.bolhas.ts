const PARAGRAPH_BREAK_PATTERN = /\n\s*\n/;
const MAX_BOLHAS = 3;
const PAUSE_MIN_MS = 600;
const PAUSE_MAX_MS = 1400;
const PAUSE_CHARS_FOR_MAX = 180;

/** Divide o texto final em até 3 bolhas; o excedente entra na última. */
export function splitIntoBolhas(text: string): string[] {
  const parts = text
    .split(PARAGRAPH_BREAK_PATTERN)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) return [];
  if (parts.length <= MAX_BOLHAS) return parts;

  const head = parts.slice(0, MAX_BOLHAS - 1);
  const tail = parts.slice(MAX_BOLHAS - 1).join('\n\n');
  return [...head, tail];
}

/** Pausa entre bolhas proporcional ao tamanho (0,6 s a 1,4 s). */
export function bolhaPauseMs(text: string): number {
  const ratio = Math.min(1, text.length / PAUSE_CHARS_FOR_MAX);
  return Math.round(PAUSE_MIN_MS + ratio * (PAUSE_MAX_MS - PAUSE_MIN_MS));
}
