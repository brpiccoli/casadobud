import { useState, type ReactNode } from 'react';
import { Activity, Check, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { COMPANION_APP_CONNECTED } from '@/features/integration';
import {
  CADENCIA_OPTIONS,
  CONTEXTO_OPTIONS,
  CONTEXTO_OUTRO_MAX_LENGTH,
  CUSTOM_MODELO_INITIAL_ITEMS,
  CUSTOM_MODELO_MAX_ITEMS,
  CUSTOM_MODELO_NAME_MAX_LENGTH,
  DURACAO_OPTIONS,
  HOOPER_MODELO,
  HOOPER_MODELO_ID,
  LEMBRETE_PADRAO,
  PRESCRIBE_SUBTITLE,
  START_DEFAULT_TIME,
} from '@/features/checkins/checkins.constants';
import type {
  CheckinAlvo,
  CheckinCadencia,
  CheckinContexto,
  CheckinDuracao,
  CheckinLembrete,
  PrescribeCheckinInput,
} from '@/features/checkins/checkins.types';
import {
  cleanItemLabels,
  combineStart,
  modeloSummary,
  prescribeSuccessMessage,
  resolveRecipients,
  substitutionNotice,
  toDateKey,
  validatePrescribe,
} from '@/features/checkins/checkins.utils';
import { useCheckinRosterQuery, usePrescribeCheckinMutation } from '@/hooks/useCheckins';

import { CheckinChoiceChips } from './CheckinChoiceChips';
import { CheckinItemsEditor } from './CheckinItemsEditor';
import { CheckinPreviewCard } from './CheckinPreviewCard';
import { CheckinRecipientsField } from './CheckinRecipientsField';
import { CheckinReminderFields } from './CheckinReminderFields';
import { CheckinStartField } from './CheckinStartField';
import {
  prescribeBodyVariants,
  prescribeCheckinStyles as styles,
  prescribeSectionVariants,
  prescribeTabVariants,
} from './PrescribeCheckinDialog.styles';
import type {
  PrescribeCheckinDialogProps,
  PrescribeCheckinFormProps,
  PrescribeCheckinTab,
} from './PrescribeCheckinDialog.types';

const TABS: ReadonlyArray<{ id: PrescribeCheckinTab; label: string }> = [
  { id: 'predefinido', label: 'Pré-definido' },
  { id: 'novo', label: 'Novo check-in' },
];

const OFFLINE_TOAST_DESCRIPTION = 'Chega ao atleta quando o app estiver conectado.';
const ERROR_TOAST = 'Não foi possível prescrever. Nada foi enviado, tente de novo.';

interface FieldProps {
  label: ReactNode;
  compact: boolean;
  children: ReactNode;
}

function Field({ label, compact, children }: FieldProps) {
  const density = compact ? 'compact' : 'normal';
  return (
    <section className={prescribeSectionVariants({ density })}>
      <p className={styles.label}>{label}</p>
      <div className={prescribeBodyVariants({ density })}>{children}</div>
    </section>
  );
}

function PrescribeCheckinForm({ initialParticipanteId, onClose }: PrescribeCheckinFormProps) {
  const [now] = useState(() => new Date());
  const rosterQuery = useCheckinRosterQuery();
  const prescribe = usePrescribeCheckinMutation();
  const roster = rosterQuery.data ?? [];
  const initialParticipante = roster.find((item) => item.id === initialParticipanteId) ?? null;

  const [tab, setTab] = useState<PrescribeCheckinTab>('predefinido');
  const [nome, setNome] = useState('');
  const [itens, setItens] = useState<string[]>(() =>
    Array.from({ length: CUSTOM_MODELO_INITIAL_ITEMS }, () => ''),
  );
  const [alvoChoice, setAlvoChoice] = useState<CheckinAlvo | null>(
    initialParticipanteId ? { tipo: 'atletas', ids: [initialParticipanteId] } : null,
  );
  const [dateId, setDateId] = useState(toDateKey(now));
  const [time, setTime] = useState(START_DEFAULT_TIME);
  const [cadencia, setCadencia] = useState<CheckinCadencia>('diario');
  const [duracao, setDuracao] = useState<CheckinDuracao>(4);
  const [contexto, setContexto] = useState<CheckinContexto>('pos_lesao');
  const [contextoOutro, setContextoOutro] = useState('');
  const [lembrete, setLembrete] = useState<CheckinLembrete>(LEMBRETE_PADRAO);

  const alvo: CheckinAlvo = alvoChoice ?? { tipo: 'categoria', categoria: 'Sub-17' };
  const isNovo = tab === 'novo';
  const compact = isNovo;
  const recipients = resolveRecipients(alvo, roster);
  const replacing = recipients.filter((item) => item.prescricaoAtiva).length;
  const labels = isNovo ? cleanItemLabels(itens) : HOOPER_MODELO.itens.map((item) => item.label);
  const inicio = combineStart(dateId, time);

  const input: PrescribeCheckinInput = {
    modeloId: HOOPER_MODELO_ID,
    novoModelo: isNovo ? { nome, itens } : null,
    alvo,
    inicio: inicio ? inicio.toISOString() : '',
    cadencia,
    duracaoSemanas: duracao,
    contexto,
    contextoOutro,
    lembrete,
  };
  const valid = validatePrescribe(input, recipients.length, now).length === 0;
  const canSubmit = valid && rosterQuery.isSuccess && !prescribe.isPending;
  const emptyRecipients = rosterQuery.isSuccess && recipients.length === 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    prescribe.mutate(input, {
      onSuccess: () => {
        toast.success(prescribeSuccessMessage(recipients), {
          description: COMPANION_APP_CONNECTED ? undefined : OFFLINE_TOAST_DESCRIPTION,
        });
        onClose();
      },
      onError: () => toast.error(ERROR_TOAST),
    });
  };

  return (
    <form
      className="group/form"
      data-compact={compact || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
    >
      <div className={styles.header}>
        <div className={styles.headerText}>
          <DialogTitle className={styles.title}>Prescrever check-in</DialogTitle>
          <DialogDescription className={styles.description}>{PRESCRIBE_SUBTITLE}</DialogDescription>
        </div>
        <DialogClose className={styles.close} aria-label="Fechar">
          <X aria-hidden />
        </DialogClose>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Tipo de check-in">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={prescribeTabVariants({ active: tab === item.id })}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isNovo ? (
        <>
          <Field label="Nome" compact={compact}>
            <input
              className={styles.input}
              value={nome}
              maxLength={CUSTOM_MODELO_NAME_MAX_LENGTH}
              placeholder="Ex.: Pós-lesão · joelho"
              aria-label="Nome do check-in"
              onChange={(event) => setNome(event.target.value)}
            />
          </Field>
          <Field
            label={
              <>
                Itens{' '}
                <span className={styles.labelSuffix}>
                  · {labels.length} de {CUSTOM_MODELO_MAX_ITEMS}
                </span>
              </>
            }
            compact={compact}
          >
            <CheckinItemsEditor itens={itens} onChange={setItens} />
          </Field>
        </>
      ) : (
        <div className={styles.modelCard} aria-label="Check-in de bem-estar selecionado">
          <span className={styles.modelIcon} aria-hidden>
            <Activity />
          </span>
          <div className={styles.modelText}>
            <p className={styles.modelName}>{HOOPER_MODELO.nome}</p>
            <p className={styles.modelMeta}>{modeloSummary(HOOPER_MODELO)}</p>
          </div>
          <Check className={styles.modelCheck} aria-hidden />
        </div>
      )}

      <div className={styles.twoColumns}>
        <Field label="Para quem" compact={compact}>
          {rosterQuery.isPending ? (
            <Skeleton className="h-8 w-48 rounded-full" />
          ) : rosterQuery.isError ? (
            <p className={styles.error} role="alert">
              Não foi possível carregar os atletas.{' '}
              <button
                type="button"
                className={styles.retry}
                onClick={() => void rosterQuery.refetch()}
              >
                Tentar de novo
              </button>
            </p>
          ) : (
            <CheckinRecipientsField
              roster={roster}
              alvo={alvo}
              initialParticipante={initialParticipante}
              onChange={setAlvoChoice}
            />
          )}
          {emptyRecipients ? <p className={styles.notice}>Ninguém vinculado ainda.</p> : null}
          {replacing > 0 ? <p className={styles.notice}>{substitutionNotice(replacing)}</p> : null}
        </Field>
        <Field label="Início" compact={compact}>
          <CheckinStartField
            now={now}
            dateId={dateId}
            time={time}
            onChange={(value) => {
              setDateId(value.dateId);
              setTime(value.time);
            }}
          />
        </Field>
      </div>

      <div className={styles.twoColumns}>
        <Field label="Cadência" compact={compact}>
          <CheckinChoiceChips
            ariaLabel="Cadência"
            value={cadencia}
            options={CADENCIA_OPTIONS}
            onChange={setCadencia}
          />
        </Field>
        <Field label="Duração" compact={compact}>
          <CheckinChoiceChips
            ariaLabel="Duração em semanas"
            value={duracao}
            options={DURACAO_OPTIONS}
            onChange={setDuracao}
          />
        </Field>
      </div>

      <Field label="Contexto" compact={compact}>
        <CheckinChoiceChips
          ariaLabel="Contexto"
          value={contexto}
          options={CONTEXTO_OPTIONS}
          onChange={setContexto}
        />
        {contexto === 'outro' ? (
          <input
            className={styles.inputSpaced}
            value={contextoOutro}
            maxLength={CONTEXTO_OUTRO_MAX_LENGTH}
            placeholder="Em poucas palavras"
            aria-label="Contexto em texto curto"
            onChange={(event) => setContextoOutro(event.target.value)}
          />
        ) : null}
      </Field>

      <Field label="Lembretes no app" compact={compact}>
        <CheckinReminderFields lembrete={lembrete} onChange={setLembrete} />
      </Field>

      <Field label="O que o atleta vê no app" compact={compact}>
        <CheckinPreviewCard labels={labels} />
      </Field>

      <div className={styles.footer}>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!canSubmit}>
          Prescrever
        </Button>
      </div>
    </form>
  );
}

export function PrescribeCheckinDialog({
  open,
  onOpenChange,
  initialParticipanteId,
}: PrescribeCheckinDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className={styles.content}>
        <PrescribeCheckinForm
          initialParticipanteId={initialParticipanteId}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
