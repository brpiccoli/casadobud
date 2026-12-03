import { useMemo, useState } from 'react';
import { Bell, CalendarDays, ChevronDown, Mail, X } from 'lucide-react';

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
import { Input } from '@/components/ui/input';
import {
  DEFAULT_SMHAT_DEADLINE_DAYS,
  DEFAULT_SMHAT_REMINDER_MAX,
  DEFAULT_SMHAT_WINDOW,
  MAX_SMHAT_WINDOW_NAME_LENGTH,
  SMHAT_DEADLINE_OPTIONS_DAYS,
  SMHAT_REMINDER_MAX_OPTIONS,
  SMHAT_REMINDER_MODE_OPTIONS,
  SMHAT_WINDOW_OPTIONS,
  type SmhatWindowOptionId,
} from '@/features/roster/roster.constants';
import type { SmhatRecipientScope, SmhatReminderMode } from '@/features/roster/roster.types';
import {
  formatDeadlineDate,
  formatDeadlineOption,
  formatSendSmhatCta,
  resolveSmhatRecipients,
  smhatDeadline,
} from '@/features/roster/roster.utils';

import { sendSmhatDialogStyles as styles } from './SendSmhatDialog.styles';
import type { SendSmhatDialogProps, SendSmhatFormProps } from './SendSmhatDialog.types';

function isSameScope(a: SmhatRecipientScope, b: SmhatRecipientScope): boolean {
  if (a.tipo !== b.tipo) return false;
  if (a.tipo === 'categoria' && b.tipo === 'categoria') return a.categoria === b.categoria;
  return true;
}

function SendSmhatForm({
  athletes,
  selectedIds,
  initialScope,
  institutionLabel,
  rosterLabel,
  isSending,
  now,
  onSend,
  onCancel,
}: SendSmhatFormProps) {
  const [scope, setScope] = useState<SmhatRecipientScope>(initialScope);
  const [windowId, setWindowId] = useState<SmhatWindowOptionId>(DEFAULT_SMHAT_WINDOW);
  const [customName, setCustomName] = useState('');
  const [deadlineDays, setDeadlineDays] = useState<number>(DEFAULT_SMHAT_DEADLINE_DAYS);
  const [reminderMode, setReminderMode] = useState<SmhatReminderMode>('diario');
  const [reminderMax, setReminderMax] = useState<number>(DEFAULT_SMHAT_REMINDER_MAX);

  const categories = useMemo(
    () =>
      [...new Set(athletes.map((athlete) => athlete.categoria))].sort((a, b) =>
        a.localeCompare(b, 'pt-BR'),
      ),
    [athletes],
  );
  const scopes = useMemo(() => {
    const options: Array<{ scope: SmhatRecipientScope; label: string; count: number }> = [
      { scope: { tipo: 'todos' }, label: `Todo o ${rosterLabel}`, count: athletes.length },
      ...categories.map((categoria) => ({
        scope: { tipo: 'categoria', categoria } satisfies SmhatRecipientScope,
        label: categoria,
        count: athletes.filter((athlete) => athlete.categoria === categoria).length,
      })),
    ];
    if (selectedIds.length === 0) return options;
    return [
      ...options,
      {
        scope: { tipo: 'selecionados' } satisfies SmhatRecipientScope,
        label: 'Selecionados',
        count: selectedIds.length,
      },
    ];
  }, [athletes, categories, rosterLabel, selectedIds.length]);

  const recipients = useMemo(
    () => resolveSmhatRecipients(scope, athletes, selectedIds),
    [scope, athletes, selectedIds],
  );
  const windowOption = SMHAT_WINDOW_OPTIONS.find((option) => option.id === windowId);
  const windowName = windowId === 'outra' ? customName.trim() : (windowOption?.label ?? '');
  const canSend = recipients.length > 0 && windowName.length > 0 && !isSending;
  const deadlineLabel = formatDeadlineOption(now, deadlineDays);
  const reminderModeLabel =
    SMHAT_REMINDER_MODE_OPTIONS.find((option) => option.id === reminderMode)?.label ?? '';

  const handleSend = () => {
    if (!canSend) return;
    onSend({
      athleteIds: recipients,
      janelaNome: windowName,
      prazoDias: deadlineDays,
      lembrete: { modo: reminderMode, maximo: reminderMax },
    });
  };

  return (
    <>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <DialogTitle className={styles.title}>Enviar pesquisa SMHAT2</DialogTitle>
          <DialogDescription className={styles.description}>
            Os atletas recebem um envelope no app. Só você vê as respostas.
          </DialogDescription>
        </div>
        <DialogClose className={styles.close} aria-label="Fechar">
          <X aria-hidden />
        </DialogClose>
      </div>

      <section className={styles.section}>
        <p className={styles.label}>Para quem</p>
        <div className={styles.chips}>
          {scopes.map((option) => (
            <Chip
              key={`${option.scope.tipo}-${option.label}`}
              size="sm"
              selected={isSameScope(scope, option.scope)}
              aria-pressed={isSameScope(scope, option.scope)}
              onClick={() => setScope(option.scope)}
            >
              {option.label} · {option.count}
            </Chip>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <p className={styles.label}>Janela</p>
        <div className={styles.chips}>
          {SMHAT_WINDOW_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              size="sm"
              selected={windowId === option.id}
              aria-pressed={windowId === option.id}
              onClick={() => setWindowId(option.id)}
            >
              {option.label}
            </Chip>
          ))}
        </div>
        {windowId === 'outra' ? (
          <Input
            autoFocus
            value={customName}
            maxLength={MAX_SMHAT_WINDOW_NAME_LENGTH}
            onChange={(event) => setCustomName(event.target.value)}
            placeholder="Nome da janela"
            aria-label="Nome da janela"
            className={styles.customName}
          />
        ) : null}
      </section>

      <div className={styles.row}>
        <section className={`${styles.section} ${styles.rowDeadline}`}>
          <p className={styles.label}>Responder até</p>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className={styles.select} aria-label="Prazo para responder">
                <CalendarDays className={styles.selectIcon} aria-hidden />
                {deadlineLabel}
                <ChevronDown className={styles.selectChevron} aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className={styles.menu}>
              {SMHAT_DEADLINE_OPTIONS_DAYS.map((days) => (
                <DropdownMenuItem
                  key={days}
                  className={styles.menuItem}
                  onSelect={() => setDeadlineDays(days)}
                >
                  {formatDeadlineOption(now, days)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </section>

        <section className={`${styles.section} ${styles.rowReminders}`}>
          <p className={styles.label}>Lembretes no app</p>
          <div className={styles.controls}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={styles.select}
                  aria-label="Frequência dos lembretes"
                >
                  <Bell className={styles.selectIcon} aria-hidden />
                  {reminderModeLabel}
                  <ChevronDown className={styles.selectChevron} aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className={styles.menu}>
                {SMHAT_REMINDER_MODE_OPTIONS.map((option) => (
                  <DropdownMenuItem
                    key={option.id}
                    className={styles.menuItem}
                    onSelect={() => setReminderMode(option.id)}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild disabled={reminderMode === 'nenhum'}>
                <button
                  type="button"
                  className={styles.select}
                  disabled={reminderMode === 'nenhum'}
                  aria-label="Máximo de lembretes"
                >
                  Máximo {reminderMax}
                  <ChevronDown className={styles.selectChevron} aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className={styles.menu}>
                {SMHAT_REMINDER_MAX_OPTIONS.map((max) => (
                  <DropdownMenuItem
                    key={max}
                    className={styles.menuItem}
                    onSelect={() => setReminderMax(max)}
                  >
                    Máximo {max}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </section>
      </div>

      <section className={styles.section}>
        <p className={styles.label}>O que o atleta vê no app</p>
        <div className={styles.preview}>
          <span className={styles.previewIcon} aria-hidden>
            <Mail />
          </span>
          <div className={styles.previewText}>
            <p className={styles.previewKicker}>SMHAT2 · 6 domínios</p>
            <p className={styles.previewTitle}>
              Pesquisa do {institutionLabel} · 10 min · até{' '}
              {formatDeadlineDate(smhatDeadline(now, deadlineDays))}
            </p>
          </div>
          <span className={styles.previewAction} aria-hidden>
            Responder
          </span>
        </div>
        <p className={styles.hint}>
          Quem não responder até o prazo aparece em Pesquisas vencidas na Fila de alertas.
        </p>
      </section>

      <div className={styles.footer}>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={handleSend} disabled={!canSend}>
          {formatSendSmhatCta(recipients.length)}
        </Button>
      </div>
    </>
  );
}

export function SendSmhatDialog({ open, onOpenChange, ...formProps }: SendSmhatDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className={styles.content}>
        <SendSmhatForm {...formProps} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
