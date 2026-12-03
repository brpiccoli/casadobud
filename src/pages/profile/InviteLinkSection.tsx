import { Copy, Share2 } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { rosterPath } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { buildInviteUrl, buildLinkedCountLabel } from '@/features/profile/profile.utils';
import { rosterTitle } from '@/features/roster/roster.utils';
import { useCurrentStaff } from '@/hooks/useCurrentStaff';
import { useRosterQuery } from '@/hooks/useRoster';

import { profilePageStyles as styles } from './Profile.styles';

export function InviteLinkSection() {
  const { papel } = useVocabulary();
  const { displayName } = useCurrentStaff();

  if (papel !== 'psicologo') return null;

  const inviteUrl = buildInviteUrl(displayName);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success('Link copiado');
    } catch {
      toast.error('Não consegui copiar o link');
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Seu link de convite · casadobud',
          url: inviteUrl,
        });
        return;
      } catch {
        // fall through to copy
      }
    }
    await copy();
  };

  return (
    <section className={styles.section} aria-labelledby="profile-invite-title">
      <h2 id="profile-invite-title" className={styles.sectionTitle}>
        Seu link de convite
      </h2>
      <p className={styles.planText}>
        Quem entra no app por este link fica vinculado a você e ganha o Bud Premium enquanto o
        vínculo existir.
      </p>
      <p className={styles.inviteUrl}>{inviteUrl}</p>
      <div className={styles.inlineActions}>
        <Button variant="ghost" size="sm" onClick={() => void copy()}>
          <Copy />
          Copiar link
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void share()}>
          <Share2 />
          Compartilhar
        </Button>
      </div>
      <LinkedRosterShortcut />
    </section>
  );
}

function LinkedRosterShortcut() {
  const { trilha, t } = useVocabulary();
  const { data } = useRosterQuery();

  if (!data) return null;

  const count = data.athletes.length;
  const rosterLabel = rosterTitle(trilha, t).toLowerCase();

  return (
    <div className={styles.linkedRow}>
      <span className={styles.linkedCount}>
        {buildLinkedCountLabel(count, t('participante'), t('participante', { plural: true }))}
      </span>
      <Link to={rosterPath(trilha)} className={styles.linkedLink}>
        Ver {rosterLabel} →
      </Link>
    </div>
  );
}
