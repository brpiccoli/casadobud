import { useEffect } from 'react';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';

import { AccountSection } from './AccountSection';
import { InviteLinkSection } from './InviteLinkSection';
import { PreferencesSection } from './PreferencesSection';
import { profilePageStyles as styles } from './Profile.styles';
import { SecuritySection } from './SecuritySection';

export function Profile() {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  useEffect(() => {
    if (window.location.hash === '#notificacoes') {
      navigate(ROUTES.profileNotifications, { replace: true });
    }
  }, [navigate]);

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
