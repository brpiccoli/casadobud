import { useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, Clock, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import {
  INTERVENTION_OUTCOME_OPTIONS,
  INTERVENTION_TYPE_OPTIONS,
  MAX_INTERVENTION_NOTE_LENGTH,
  PASSO3_AXES,
  PASSO3_OUTCOME_OPTIONS,
} from '@/features/athletes/athletes.constants';
import type {
  IntervencaoDesfecho,
  IntervencaoTipo,
  Passo3Desfecho,
  Passo3Eixos,
} from '@/features/athletes/athletes.types';
import {
  alertLevelLabel,
  buildDateOptions,
  combineDateAndTime,
  currentDateId,
  currentTime,
  formatAlertCount,
  resolvePasso3,
  validateIntervention,
  type InterventionDraft,
} from '@/features/athletes/athletes.utils';

import { registerInterventionDialogStyles as styles } from './RegisterInterventionDialog.styles';
import type {
  AxisSelectProps,
  RegisterInterventionDialogProps,
  RegisterInterventionFormProps,
} from './RegisterInterventionDialog.types';

const END_OF_TIME = new Date(8.64e15);

const ERROR_COPY = {
  quando_futuro: 'A data e a hora não podem estar no futuro.',
  passo3_incompleto:
    'Complete os quatro eixos e o desfecho da avaliação, ou deixe a avaliação em branco.',
} as const;

function AxisSelect({ label, value, options, onChange }: AxisSelectProps) {
  const current = options.find((option) => option.id === value);

  return (
    <div className={styles.axisRow}>
      <span>{label}</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={styles.axisPill} aria-label={label}>
            {current?.label ?? 'Escolher'}
            <ChevronDown aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={styles.menu}>
          {options.map((option) => (
            <DropdownMenuItem
              key={option.id}
              className={styles.menuItem}
              onSelect={() => onChange(option.id)}
            >
              {option.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function RegisterInterventionForm({
  athleteName,
  alertasAbertos,
  preferredAlertaId,
  isSaving,
  onSubmit,
  onCancel,
}: RegisterInterventionFormProps) {
  const [now] = useState(() => new Date());
  const targetAlert =
    alertasAbertos.find((alerta) => alerta.id === preferredAlertaId) ?? alertasAbertos[0] ?? null;
  const dateOptions = buildDateOptions(now);

  const [tipo, setTipo] = useState<IntervencaoTipo>('presencial');
  const [dateId, setDateId] = useState(currentDateId(now));
  const [time, setTime] = useState(currentTime(now));
  const [nota, setNota] = useState('');
  const [desfecho, setDesfecho] = useState<IntervencaoDesfecho | null>(null);
  const [fecharAlerta, setFecharAlerta] = useState(Boolean(targetAlert));
  const [passo3Open, setPasso3Open] = useState(true);
  const [eixos, setEixos] = useState<Partial<Passo3Eixos>>({});
  const [passo3Desfecho, setPasso3Desfecho] = useState<Passo3Desfecho | null>(null);

  const quando = combineDateAndTime(dateId, time);
  const draft: InterventionDraft = {
    tipo,
    quando,
    nota,
    desfecho,
    passo3: { eixos, desfecho: passo3Desfecho },
  };
  const [submitFailed, setSubmitFailed] = useState(false);
  const errors = validateIntervention(draft, END_OF_TIME);
  const visibleError =
    submitFailed || errors.includes('quando_invalido')
      ? ERROR_COPY.quando_futuro
      : errors.includes('passo3_incompleto')
        ? ERROR_COPY.passo3_incompleto
        : null;
  const canSubmit = errors.length === 0 && !isSaving;
  const dateLabel = dateOptions.find((option) => option.id === dateId)?.label ?? dateId;

  const handleSubmit = () => {
    if (!canSubmit || !quando || !desfecho) return;
    if (validateIntervention(draft, new Date()).includes('quando_futuro')) {
      setSubmitFailed(true);
      return;
    }
    onSubmit({
      tipo,
      quando: quando.toISOString(),
      nota: nota.trim(),
      desfecho,
      fecharAlertaId: fecharAlerta && targetAlert ? targetAlert.id : null,
      passo3: resolvePasso3(draft.passo3),
    });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
    >
      <div className={styles.header}>
        <div className={styles.headerText}>
          <DialogTitle className={styles.title}>Registrar intervenção</DialogTitle>
          <DialogDescription className={styles.description}>
            {athleteName} ·{' '}
            {alertasAbertos.length === 0
              ? 'sem alertas abertos'
              : formatAlertCount(alertasAbertos.length)}
          </DialogDescription>
        </div>
        <DialogClose className={styles.close} aria-label="Fechar">
          <X aria-hidden />
        </DialogClose>
      </div>

      <section className={styles.section}>
        <p className={styles.label}>Tipo</p>
        <div className={styles.chips}>
          {INTERVENTION_TYPE_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              size="sm"
              selected={tipo === option.id}
              aria-pressed={tipo === option.id}
              onClick={() => setTipo(option.id)}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <p className={styles.label}>Quando</p>
        <div className={styles.chips}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className={styles.pill} aria-label="Data da intervenção">
                <CalendarDays className={styles.pillIcon} aria-hidden />
                {dateLabel}
                <ChevronDown className={styles.pillChevron} aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className={styles.menu}>
              {dateOptions.map((option) => (
                <DropdownMenuItem
                  key={option.id}
                  className={styles.menuItem}
                  onSelect={() => {
                    setDateId(option.id);
                    setSubmitFailed(false);
                  }}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <label className={styles.pill}>
            <Clock className={styles.pillIcon} aria-hidden />
            <input
              type="time"
              className={styles.timeInput}
              value={time}
              aria-label="Hora da intervenção"
              onChange={(event) => {
                setTime(event.target.value);
                setSubmitFailed(false);
              }}
            />
          </label>
        </div>
      </section>

      <section className={styles.section}>
        <p className={styles.label}>Nota</p>
        <div className={styles.noteBox}>
          <textarea
            className={styles.noteInput}
            value={nota}
            maxLength={MAX_INTERVENTION_NOTE_LENGTH}
            placeholder="O que aconteceu e o que foi combinado. Fica só na casadobud."
            aria-label="Nota da intervenção"
            onChange={(event) => setNota(event.target.value)}
          />
          <span className={styles.noteCounter}>
            {nota.length}/{MAX_INTERVENTION_NOTE_LENGTH}
          </span>
        </div>
      </section>

      <section className={styles.section}>
        <p className={styles.label}>Desfecho</p>
        <div className={styles.chips}>
          {INTERVENTION_OUTCOME_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              size="sm"
              selected={desfecho === option.id}
              aria-pressed={desfecho === option.id}
              onClick={() => setDesfecho(option.id)}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </section>

      {targetAlert ? (
        <div className={styles.alertToggle}>
          <Switch
            id="fechar-alerta"
            checked={fecharAlerta}
            onCheckedChange={setFecharAlerta}
            aria-label={`Fechar o alerta ${alertLevelLabel(targetAlert.nivel)}`}
          />
          <label htmlFor="fechar-alerta">
            Fechar o alerta {alertLevelLabel(targetAlert.nivel)}
          </label>
        </div>
      ) : null}

      <section className={styles.passo3} aria-label="Avaliação clínica (Passo 3)">
        <button
          type="button"
          className={styles.passo3Header}
          aria-expanded={passo3Open}
          onClick={() => setPasso3Open((current) => !current)}
        >
          <span className={styles.passo3Title}>
            Avaliação clínica (Passo 3) · <span className={styles.passo3Optional}>opcional</span>
          </span>
          {passo3Open ? (
            <ChevronUp className="size-4" aria-hidden />
          ) : (
            <ChevronDown className="size-4" aria-hidden />
          )}
        </button>
        {passo3Open ? (
          <>
            {PASSO3_AXES.map((axis) => (
              <AxisSelect
                key={axis.key}
                label={axis.label}
                value={eixos[axis.key]}
                options={axis.options}
                onChange={(id) => setEixos((current) => ({ ...current, [axis.key]: id }))}
              />
            ))}
            <div className={styles.passo3Outcome}>
              <p className={styles.label}>Desfecho</p>
              <div className={styles.chips}>
                {PASSO3_OUTCOME_OPTIONS.map((option) => (
                  <Chip
                    key={option.id}
                    size="sm"
                    selected={passo3Desfecho === option.id}
                    aria-pressed={passo3Desfecho === option.id}
                    onClick={() =>
                      setPasso3Desfecho((current) => (current === option.id ? null : option.id))
                    }
                  >
                    {option.label}
                  </Chip>
                ))}
              </div>
            </div>
          </>
        ) : null}
      </section>

      {visibleError ? (
        <p className={styles.error} role="alert">
          {visibleError}
        </p>
      ) : null}

      <div className={styles.footer}>
        <span className={styles.footerHint}>Registro auditado · só você vê</span>
        <div className={styles.footerActions}>
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" disabled={!canSubmit}>
            Registrar
          </Button>
        </div>
      </div>
    </form>
  );
}

export function RegisterInterventionDialog({
  open,
  onOpenChange,
  ...formProps
}: RegisterInterventionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className={styles.content}>
        <RegisterInterventionForm {...formProps} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
