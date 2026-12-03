import { useEffect, useState } from 'react';
import { useParams } from 'react-router';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { INVITE_COPY } from '@/features/invite/invite.constants';
import { resolveInviteLink } from '@/features/invite/invite.service';
import type { InviteLinkResolution, InvitePlatform } from '@/features/invite/invite.types';
import {
  buildInviteActiveSubtitle,
  buildInviteQrImageUrl,
  buildInviteStoreLinks,
  detectInvitePlatform,
  normalizeInviteSlug,
} from '@/features/invite/invite.utils';

import { inviteLandingStyles as styles } from './InviteLanding.styles';

function openDeferredDeepLink(deepLinkUrl: string, storeUrl: string) {
  const started = Date.now();
  window.location.href = deepLinkUrl;

  window.setTimeout(() => {
    if (Date.now() - started < 1600) {
      window.location.href = storeUrl;
    }
  }, 900);
}

export function InviteLanding() {
  const { slug: rawSlug } = useParams<{ slug: string }>();
  const slug = normalizeInviteSlug(rawSlug);
  const [platform] = useState<InvitePlatform>(() => detectInvitePlatform());
  const [resolution, setResolution] = useState<InviteLinkResolution | null>(null);

  useEffect(() => {
    let cancelled = false;
    void resolveInviteLink(slug).then((result) => {
      if (!cancelled) setResolution(result);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!resolution) {
    return (
      <AuthLayout title={INVITE_COPY.loadingTitle} subtitle={INVITE_COPY.loadingBody}>
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </AuthLayout>
    );
  }

  if (resolution.status !== 'ativo') {
    const title =
      resolution.status === 'indisponivel'
        ? INVITE_COPY.titleUnavailable
        : INVITE_COPY.titleMissing;
    const subtitle =
      resolution.status === 'indisponivel' ? INVITE_COPY.unavailableBody : INVITE_COPY.missingBody;

    return (
      <AuthLayout title={title} subtitle={subtitle}>
        <p className={styles.hint}>Se precisar de ajuda, fale com quem te enviou o link.</p>
      </AuthLayout>
    );
  }

  const links = buildInviteStoreLinks(resolution.slug);
  const subtitle = buildInviteActiveSubtitle(resolution.psicologoNome, resolution.instituicaoNome);

  if (platform === 'desktop') {
    return (
      <AuthLayout title={INVITE_COPY.desktopTitle} subtitle={INVITE_COPY.desktopBody}>
        <div className={styles.actions}>
          <div className={styles.qrWrap}>
            <img
              className={styles.qrImage}
              src={buildInviteQrImageUrl(links.publicUrl)}
              alt={`QR code do convite ${resolution.slug}`}
              width={180}
              height={180}
            />
          </div>
          <p className={styles.urlText}>{links.publicUrl.replace(/^https:\/\//, '')}</p>
          <p className={styles.hint}>{subtitle}</p>
        </div>
      </AuthLayout>
    );
  }

  const storeUrl = platform === 'ios' ? links.appStoreUrl : links.playStoreUrl;
  const storeLabel = platform === 'ios' ? INVITE_COPY.iosCta : INVITE_COPY.androidCta;

  return (
    <AuthLayout title={INVITE_COPY.titleActive} subtitle={subtitle}>
      <div className={styles.actions}>
        <Button
          type="button"
          size="xl"
          className={styles.storeButton}
          onClick={() => openDeferredDeepLink(links.deepLinkUrl, storeUrl)}
        >
          {storeLabel}
        </Button>
      </div>
    </AuthLayout>
  );
}
