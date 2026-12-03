/** Domínio canônico do link de convite (Contrato §7 · falecombud.com.br/c/{slug}). */
export const INVITE_PUBLIC_ORIGIN = 'https://falecombud.com.br';

/**
 * Placeholders até o Companion publicar IDs reais das lojas.
 * O slug segue no query `c` para o deferred deep link.
 */
export const INVITE_APP_STORE_BASE =
  'https://apps.apple.com/br/app/bud/id0000000000';
export const INVITE_PLAY_STORE_BASE =
  'https://play.google.com/store/apps/details?id=br.com.falecombud.app';

/** Scheme reservado para o Companion abrir o convite com o app instalado. */
export const INVITE_APP_SCHEME = 'bud';

export const INVITE_COPY = {
  titleActive: 'Bud Premium liberado',
  titleUnavailable: 'Link indisponível',
  titleMissing: 'Link não encontrado',
  desktopTitle: 'Abra pelo celular',
  desktopBody:
    'Este convite abre o app Bud no celular. Escaneie o QR ou envie o link para você mesmo.',
  iosCta: 'Baixar na App Store',
  androidCta: 'Baixar no Google Play',
  openAppCta: 'Abrir no app Bud',
  unavailableBody:
    'Este convite não está mais ativo. Peça um novo link para a pessoa que te convidou.',
  missingBody: 'Não encontramos esse convite. Confira o endereço ou peça um novo link.',
  loadingTitle: 'Abrindo seu convite…',
  loadingBody: 'Só um instante.',
} as const;
