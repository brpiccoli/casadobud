import { Bell, ChevronRight, Sun } from 'lucide-react';
import { useNavigate } from 'react-router';

import { Switch } from '@/components/ui/switch';
import { ROUTES } from '@/constants/routes';
import { useTheme } from '@/contexts/ThemeContext';

import { profilePageStyles as styles } from './Profile.styles';

export function PreferencesSection() {
  const navigate = useNavigate();
  const { isDarkMode, setMode } = useTheme();

  return (
    <section className={styles.section} aria-labelledby="profile-preferences-title">
      <h2 id="profile-preferences-title" className={styles.sectionTitle}>
        Preferências
      </h2>

      <ul className={styles.preferenceList}>
        <li className={styles.preferenceRow}>
          <Sun className={styles.preferenceIcon} aria-hidden />
          <label htmlFor="preference-light-theme" className={styles.preferenceLabel}>
            Tema claro
          </label>
          <Switch
            id="preference-light-theme"
            checked={!isDarkMode}
            onCheckedChange={(checked) => void setMode(checked ? 'light' : 'dark')}
          />
        </li>
        <li className={styles.preferenceRow}>
          <Bell className={styles.preferenceIcon} aria-hidden />
          <button
            type="button"
            id="preference-email-notifications"
            className={styles.preferenceNav}
            onClick={() => navigate(ROUTES.profileNotifications)}
          >
            <span className={styles.preferenceLabel}>Notificações por e-mail</span>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </button>
        </li>
      </ul>
    </section>
  );
}
