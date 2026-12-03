import {
  buildInviteActiveSubtitle,
  buildInvitePublicUrl,
  buildInviteStoreLinks,
  detectInvitePlatform,
  normalizeInviteSlug,
} from './invite.utils';

describe('invite.utils', () => {
  it('normaliza o slug', () => {
    expect(normalizeInviteSlug(' /Marina-Aurora/ ')).toBe('marina-aurora');
  });

  it('monta a URL pública e os links das lojas com o slug', () => {
    const links = buildInviteStoreLinks('marina-aurora');
    expect(buildInvitePublicUrl('marina-aurora')).toBe('https://falecombud.com.br/c/marina-aurora');
    expect(links.appStoreUrl).toContain('c=marina-aurora');
    expect(links.playStoreUrl).toContain(encodeURIComponent('c=marina-aurora'));
    expect(links.deepLinkUrl).toBe('bud://c/marina-aurora');
  });

  it('detecta iOS, Android e desktop', () => {
    expect(detectInvitePlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(
      'ios',
    );
    expect(detectInvitePlatform('Mozilla/5.0 (Linux; Android 14)')).toBe('android');
    expect(detectInvitePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)')).toBe('desktop');
  });

  it('monta subtítulo humano com psicólogo e instituição', () => {
    expect(buildInviteActiveSubtitle('Marina Couto', 'Aurora Logística')).toContain(
      'Marina Couto · Aurora Logística',
    );
  });
});
