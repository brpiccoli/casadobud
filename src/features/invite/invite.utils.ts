import {
  INVITE_APP_SCHEME,
  INVITE_APP_STORE_BASE,
  INVITE_PLAY_STORE_BASE,
  INVITE_PUBLIC_ORIGIN,
} from './invite.constants';
import type { InvitePlatform, InviteStoreLinks } from './invite.types';

export function normalizeInviteSlug(raw: string | undefined): string {
  return (raw ?? '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
}

export function buildInvitePublicUrl(slug: string): string {
  return `${INVITE_PUBLIC_ORIGIN}/c/${normalizeInviteSlug(slug)}`;
}

export function buildInviteStoreLinks(slug: string): InviteStoreLinks {
  const normalized = normalizeInviteSlug(slug);
  const publicUrl = buildInvitePublicUrl(normalized);
  const deferred = encodeURIComponent(normalized);

  return {
    publicUrl,
    deepLinkUrl: `${INVITE_APP_SCHEME}://c/${normalized}`,
    appStoreUrl: `${INVITE_APP_STORE_BASE}?c=${deferred}`,
    playStoreUrl: `${INVITE_PLAY_STORE_BASE}&referrer=${encodeURIComponent(`c=${normalized}`)}`,
  };
}

export function detectInvitePlatform(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
): InvitePlatform {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

export function buildInviteActiveSubtitle(
  psicologoNome: string | null,
  instituicaoNome: string | null,
): string {
  if (psicologoNome && instituicaoNome) {
    return `Você entrou pelo link de ${psicologoNome} · ${instituicaoNome}. Baixe o app Bud para continuar e liberar o Premium.`;
  }
  if (psicologoNome) {
    return `Você entrou pelo link de ${psicologoNome}. Baixe o app Bud para continuar e liberar o Premium.`;
  }
  return 'Baixe o app Bud para continuar. Quem entra por este link ganha o Bud Premium enquanto o vínculo existir.';
}

/** QR via endpoint público estável; Companion pode trocar por gerador local depois. */
export function buildInviteQrImageUrl(publicUrl: string, size = 180): string {
  const params = new URLSearchParams({
    size: `${size}x${size}`,
    data: publicUrl,
    margin: '8',
  });
  return `https://api.qrserver.com/v1/create-qr-code/?${params.toString()}`;
}
