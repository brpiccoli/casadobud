import { OPS_ALWAYS_ALLOWED_EMAILS } from '@/constants/auth';

export function parseEmailList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.length > 0);
}

export function isOpsAlwaysAllowedEmail(email: string | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (OPS_ALWAYS_ALLOWED_EMAILS as readonly string[]).includes(normalized);
}

export function isEmailAllowed(email: string | undefined, allowedEmails: string[]): boolean {
  if (isOpsAlwaysAllowedEmail(email)) return true;
  if (allowedEmails.length === 0) return true;
  if (!email) return false;
  return allowedEmails.includes(email.trim().toLowerCase());
}

/** Mascara e-mail para confirmação de recuperação (ex.: m***a@empresa.com). */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] ?? ''}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

/** Copy humana do primeiro acesso (152:486) — sem jargão técnico. */
export function buildFirstAccessSubtitle(institutionName: string | null | undefined): string {
  const institution = institutionName?.trim();
  if (institution) {
    return `Sua conta na casadobud já foi criada pelo time do Bud para a ${institution}. Defina uma senha para o primeiro acesso. O link vale por 7 dias.`;
  }
  return 'Sua conta na casadobud já foi criada pelo time do Bud. Defina uma senha para o primeiro acesso. O link vale por 7 dias.';
}
