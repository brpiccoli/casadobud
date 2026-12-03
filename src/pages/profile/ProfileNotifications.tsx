import { useMemo, useState } from 'react';
import { ArrowLeft, Clock, Lock } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ROUTES } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import {
  NOTIFICATION_DIAS,
  NOTIFICATION_FREQUENCIAS,
  NOTIFICATION_HORARIOS,
  NOTIFICATION_MODOS,
  notificationTypesForContext,
  type NotifModo,
  type NotifTipo,
} from '@/features/notifications/notifications.constants';
import type {
  EmergencyPlanDraft,
  NotifDiaId,
  NotifFrequencia,
} from '@/features/notifications/notifications.types';
import {
  buildEmailPreview,
  loadNotificationPrefs,
  saveNotificationPrefs,
} from '@/features/notifications/notifications.utils';
import { useCurrentStaff } from '@/hooks/useCurrentStaff';

import { EmergencyPlanCard } from './EmergencyPlanCard';
import { profileNotificationsStyles as styles } from './ProfileNotifications.styles';

const WEEKEND_DAYS: NotifDiaId[] = ['sab', 'dom'];

export function ProfileNotifications() {
  const { trilha, papel, instituicaoNome, t } = useVocabulary();
  const { displayName } = useCurrentStaff();
  const types = useMemo(() => notificationTypesForContext({ trilha, papel }), [trilha, papel]);

  const initialSelected = useMemo(
    () => types.filter((item) => item.locked || item.defaultOn).map((item) => item.id),
    [types],
  );

  const [prefs, setPrefs] = useState(() => loadNotificationPrefs(initialSelected));

  const instituicaoLabel = instituicaoNome || t('instituicao');
  const planTitleLabel = t('instituicao', { maiuscula: true });
  const preview = buildEmailPreview(prefs.modo, instituicaoLabel, trilha);

  const setSelected = (selected: NotifTipo[]) => setPrefs((current) => ({ ...current, selected }));
  const setModo = (modo: NotifModo) => setPrefs((current) => ({ ...current, modo }));
  const setFrequencia = (frequencia: NotifFrequencia) =>
    setPrefs((current) => ({ ...current, frequencia }));
  const setHorario = (horario: string) => setPrefs((current) => ({ ...current, horario }));
  const setDias = (dias: NotifDiaId[] | ((current: NotifDiaId[]) => NotifDiaId[])) =>
    setPrefs((current) => ({
      ...current,
      dias: typeof dias === 'function' ? dias(current.dias) : dias,
    }));
  const setSemFimDeSemana = (semFimDeSemana: boolean) =>
    setPrefs((current) => ({ ...current, semFimDeSemana }));
  const setPlan = (plan: EmergencyPlanDraft) => setPrefs((current) => ({ ...current, plan }));

  const toggleType = (id: NotifTipo) =>
    setSelected(
      prefs.selected.includes(id)
        ? prefs.selected.filter((item) => item !== id)
        : [...prefs.selected, id],
    );

  const toggleDay = (id: NotifDiaId) =>
    setDias((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const toggleWeekend = (checked: boolean) => {
    setSemFimDeSemana(checked);
    if (checked) setDias((current) => current.filter((item) => !WEEKEND_DAYS.includes(item)));
  };

  const save = () => {
    try {
      saveNotificationPrefs(prefs);
      toast.success('Preferências salvas');
    } catch {
      toast.error('Não consegui salvar; tente de novo');
    }
  };

  return (
    <div className={styles.root}>
      <Link to={ROUTES.profile} className={styles.back}>
        <ArrowLeft aria-hidden />
        Perfil
      </Link>

      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Notificações por e-mail</h1>
          <p className={styles.subtitle}>
            Escolha o que a casadobud te avisa por e-mail e como. O alerta vermelho sempre chega na
            hora.
          </p>
        </div>
        <Button onClick={save}>Salvar preferências</Button>
      </header>

      <div className={styles.grid}>
        <div className={styles.column}>
          {papel === 'psicologo' ? (
            <EmergencyPlanCard
              instituicaoLabel={planTitleLabel}
              trilha={trilha}
              primaryName={displayName}
              plan={prefs.plan}
              onChange={setPlan}
            />
          ) : null}

          <section className={styles.card} aria-labelledby="notif-what-title">
            <h2 id="notif-what-title" className={styles.cardTitle}>
              O que
            </h2>
            <ul className={styles.optionList}>
              {types.map((item) => (
                <li key={item.id} className={styles.optionRow}>
                  <Checkbox
                    id={`notif-${item.id}`}
                    className="size-5 rounded-md"
                    checked={prefs.selected.includes(item.id)}
                    disabled={item.locked}
                    onCheckedChange={() => toggleType(item.id)}
                  />
                  <Label
                    htmlFor={`notif-${item.id}`}
                    className={item.locked ? styles.optionLabelLocked : styles.optionLabel}
                  >
                    {item.label}
                  </Label>
                  {item.locked ? <Lock className={styles.optionLock} aria-hidden /> : null}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className={styles.column}>
          <section className={styles.card} aria-labelledby="notif-how-title">
            <h2 id="notif-how-title" className={styles.cardTitle}>
              Como
            </h2>
            <div className={styles.tabs}>
              {NOTIFICATION_MODOS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={styles.tab}
                  aria-pressed={prefs.modo === option.id}
                  onClick={() => setModo(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <h3 className={styles.subTitle}>Prévia</h3>
            <div className={styles.preview} aria-live="polite">
              <div className={styles.previewHeader}>
                <p>
                  De:
                  <span className={styles.previewHeaderValue}>
                    {' '}
                    casadobud {'<acesso@falecombud.com.br>'}
                  </span>
                </p>
                <p>
                  Assunto:<span className={styles.previewHeaderValue}> {preview.subject}</span>
                </p>
              </div>
              <div className={styles.previewBody}>
                <p className={styles.previewBrand}>
                  casa<span className={styles.previewBrandAccent}>do</span>bud
                </p>
                <p className={styles.previewHeading}>{preview.heading}</p>
                <p className={styles.previewText}>{preview.body}</p>
                <span className={styles.previewCta}>{preview.cta}</span>
                <p className={styles.previewFooter}>
                  casadobud · falecombud.com.br · Ajustar notificações
                </p>
              </div>
            </div>
          </section>

          <section className={styles.card} aria-labelledby="notif-when-title">
            <h2 id="notif-when-title" className={styles.cardTitle}>
              Quando
            </h2>
            <div className={styles.whenGrid}>
              <div>
                <h3 className={styles.subTitle}>Frequência</h3>
                <div className={styles.chipsRow}>
                  {NOTIFICATION_FREQUENCIAS.map((option) => (
                    <Chip
                      key={option.id}
                      selected={prefs.frequencia === option.id}
                      aria-pressed={prefs.frequencia === option.id}
                      onClick={() => setFrequencia(option.id)}
                    >
                      {option.label}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <h3 className={styles.subTitle}>Horário</h3>
                <Select value={prefs.horario} onValueChange={setHorario}>
                  <SelectTrigger className={styles.timeTrigger} aria-label="Horário do e-mail">
                    <Clock aria-hidden />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {NOTIFICATION_HORARIOS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className={styles.whenGrid}>
              <div>
                <h3 className={styles.subTitle}>Dias da semana</h3>
                <div className={styles.daysRow}>
                  {NOTIFICATION_DIAS.map((dia) => (
                    <button
                      key={dia.id}
                      type="button"
                      className={styles.day}
                      aria-label={dia.label}
                      aria-pressed={prefs.dias.includes(dia.id)}
                      disabled={prefs.semFimDeSemana && WEEKEND_DAYS.includes(dia.id)}
                      onClick={() => toggleDay(dia.id)}
                    >
                      {dia.initial}
                    </button>
                  ))}
                </div>
              </div>
              <label className={styles.weekendRow}>
                <Switch checked={prefs.semFimDeSemana} onCheckedChange={toggleWeekend} />
                Não enviar fim de semana
              </label>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
