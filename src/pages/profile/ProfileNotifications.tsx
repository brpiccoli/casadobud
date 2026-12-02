import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';

import { profilePageStyles as styles } from './Profile.styles';
import {
  NOTIFICATION_MODOS,
  notificationTypesForContext,
  type NotifModo,
  type NotifTipo,
} from '@/features/notifications/notifications.constants';

export function ProfileNotifications() {
  const navigate = useNavigate();
  const { trilha, papel, t } = useVocabulary();
  const types = useMemo(
    () => notificationTypesForContext({ trilha, papel }),
    [trilha, papel],
  );

  const [selected, setSelected] = useState<NotifTipo[]>(() =>
    types.filter((item) => item.locked || item.defaultOn).map((item) => item.id),
  );
  const [modo, setModo] = useState<NotifModo>('na_hora');
  const [frequencia, setFrequencia] = useState<'diaria' | 'semanal'>('diaria');
  const [semFimDeSemana, setSemFimDeSemana] = useState(true);

  const preview =
    modo === 'na_hora'
      ? {
          subject: 'Novo alerta na casadobud',
          body: `Olá. Chegou 1 alerta âmbar há poucos minutos.`,
          cta: 'Abrir na casadobud',
        }
      : {
          subject: 'Seu resumo de hoje',
          body: 'Desde o último resumo: 3 alertas âmbar · 4 pesquisas pendentes.',
          cta: 'Ver tudo na casadobud',
        };

  const toggle = (id: NotifTipo, locked: boolean) => {
    if (locked) return;
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const save = () => {
    // Scaffold: persiste em localStorage até fn_salvar_preferencias / Resend.
    try {
      window.localStorage.setItem(
        'casadobud:notif-prefs',
        JSON.stringify({ selected, modo, frequencia, semFimDeSemana }),
      );
      toast.success('Preferências salvas');
    } catch {
      toast.error('Não consegui salvar; tente de novo');
    }
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <Button
          variant="quiet"
          size="icon-sm"
          aria-label="Voltar ao perfil"
          onClick={() => navigate(ROUTES.profile)}
        >
          <ArrowLeft />
        </Button>
        <h1 className={styles.title}>Plano de emergência e notificações</h1>
        <p className={styles.subtitle}>
          Escolha o que receber, como e quando. O alerta vermelho sempre chega na hora.
        </p>
      </header>

      {papel === 'psicologo' ? (
        <section className={styles.section} aria-labelledby="emergency-plan-title">
          <h2 id="emergency-plan-title" className={styles.sectionTitle}>
            Plano de emergência da {t('instituicao')}
          </h2>
          <p className={styles.planText}>
            Contato primário, secundário, SLA (15–120 min) e orientação — scaffolding até a RPC
            salvar_plano_emergencia. Sem plano completo, o alerta vermelho não escala.
          </p>
          <p className={styles.inviteHint}>
            O alerta vermelho só funciona com o plano preenchido.
          </p>
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="notif-what-title">
        <h2 id="notif-what-title" className={styles.sectionTitle}>
          O que
        </h2>
        <ul className={styles.preferenceList}>
          {types.map((item) => (
            <li key={item.id} className={styles.preferenceRow}>
              <Checkbox
                id={`notif-${item.id}`}
                checked={selected.includes(item.id)}
                disabled={item.locked}
                onCheckedChange={() => toggle(item.id, Boolean(item.locked))}
              />
              <Label htmlFor={`notif-${item.id}`} className={styles.preferenceLabel}>
                {item.label}
                {item.locked ? (
                  <span className={styles.comingSoon}> · sempre na hora</span>
                ) : null}
              </Label>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="notif-how-title">
        <h2 id="notif-how-title" className={styles.sectionTitle}>
          Como
        </h2>
        <div className={styles.inlineActions}>
          {NOTIFICATION_MODOS.map((option) => (
            <Button
              key={option.id}
              variant={modo === option.id ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setModo(option.id)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        <div className={styles.emailPreview} aria-live="polite">
          <p className={styles.emailSubject}>{preview.subject}</p>
          <p className={styles.planText}>{preview.body}</p>
          <p className={styles.planLink}>{preview.cta}</p>
          <p className={styles.inviteHint}>Ajustar notificações · acesso@falecombud.com.br</p>
        </div>
      </section>

      {modo === 'resumo' ? (
        <section className={styles.section} aria-labelledby="notif-when-title">
          <h2 id="notif-when-title" className={styles.sectionTitle}>
            Quando
          </h2>
          <div className={styles.inlineActions}>
            <Button
              variant={frequencia === 'diaria' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFrequencia('diaria')}
            >
              Diária
            </Button>
            <Button
              variant={frequencia === 'semanal' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFrequencia('semanal')}
            >
              Semanal
            </Button>
          </div>
          <label className={styles.preferenceRow}>
            <Checkbox
              checked={semFimDeSemana}
              onCheckedChange={(checked) => setSemFimDeSemana(Boolean(checked))}
            />
            <span className={styles.preferenceLabel}>Não enviar fim de semana</span>
          </label>
        </section>
      ) : null}

      <div className={styles.footer}>
        <Button onClick={save}>Salvar preferências</Button>
      </div>
    </div>
  );
}
