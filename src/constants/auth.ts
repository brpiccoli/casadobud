import { ROUTES } from '@/constants/routes';

export const PASSWORD_MIN_LENGTH = 8;

export const BUD_CONTACT_URL = 'mailto:suporte@falecombud.com.br';

/** Conta ops Bud — sempre passa na allowlist do front, independente de env. */
export const OPS_ALWAYS_ALLOWED_EMAILS = ['suporte@falecombud.com.br'] as const;

/** Remetente Auth/notificações da casadobud (SMTP Resend · console). */
export const AUTH_EMAIL_SENDER = {
  name: 'casadobud',
  email: 'acesso@falecombud.com.br',
} as const;

/** Splash: após este tempo sem sessão resolvida, mostra “Sem conexão…”. */
export const SESSION_OFFLINE_HINT_MS = 10_000;

export function buildPasswordResetRedirectUrl(): string {
  return `${window.location.origin}${ROUTES.resetPassword}`;
}
