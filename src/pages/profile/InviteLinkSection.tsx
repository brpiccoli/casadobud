import { Copy, Share2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { buildInviteUrl } from '@/features/profile/profile.utils';
import { useCurrentStaff } from '@/hooks/useCurrentStaff';

import { profilePageStyles as styles } from './Profile.styles';

export function InviteLinkSection() {
  const { papel, t } = useVocabulary();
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
      <p className={styles.inviteHint}>
        Tipo da {t('instituicao')}: definido na criação da conta (somente leitura).
      </p>
    </section>
  );
}
