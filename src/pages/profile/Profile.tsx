import { LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import { useVocabulary } from '@/contexts/VocabularyContext';

import { AccountSection } from './AccountSection';
import { InviteLinkSection } from './InviteLinkSection';
import { PreferencesSection } from './PreferencesSection';
import { profilePageStyles as styles } from './Profile.styles';
import { SecuritySection } from './SecuritySection';

export function Profile() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { papel } = useVocabulary();

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <h1 className={styles.title}>Perfil</h1>
        <p className={styles.subtitle}>Sua conta na casadobud.</p>
      </header>

      <div className={styles.grid}>
        <AccountSection />
        <SecuritySection />
        <PreferencesSection />
        <InviteLinkSection />
        {papel === 'psicologo' ? (
          <section className={styles.section} aria-labelledby="profile-emergency-link">
            <h2 id="profile-emergency-link" className={styles.sectionTitle}>
              Plano de emergência e notificações
            </h2>
            <p className={styles.planText}>
              Configure o plano da instituição e o que chega por e-mail.
            </p>
            <Link to={ROUTES.profileNotifications} className={styles.planLink}>
              Abrir plano e notificações
            </Link>
          </section>
        ) : null}
      </div>

      <div className={styles.footer}>
        <Button variant="ghost" onClick={() => void handleSignOut()}>
          <LogOut />
          Sair da conta
        </Button>
      </div>
    </div>
  );
}
