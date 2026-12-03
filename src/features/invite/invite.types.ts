export type InviteLinkStatus = 'ativo' | 'indisponivel' | 'nao_encontrado';

export type InvitePlatform = 'ios' | 'android' | 'desktop';

export type InviteLinkResolution = {
  slug: string;
  status: InviteLinkStatus;
  psicologoNome: string | null;
  instituicaoNome: string | null;
  /** True quando a resolução veio do mock local (RPC/GET ainda ausente). */
  fromMock: boolean;
};

export type InviteStoreLinks = {
  appStoreUrl: string;
  playStoreUrl: string;
  deepLinkUrl: string;
  publicUrl: string;
};
