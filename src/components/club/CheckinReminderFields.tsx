import { Bell } from 'lucide-react';

import {
  LEMBRETE_HINT,
  LEMBRETE_HORARIOS,
  LEMBRETE_MAX_OPTIONS,
  LEMBRETE_REPETIR_OPTIONS,
} from '@/features/checkins/checkins.constants';
import {
  lembreteHorarioLabel,
  lembreteMaxLabel,
  lembreteRepetirLabel,
} from '@/features/checkins/checkins.utils';

import { CheckinPillSelect } from './CheckinPillSelect';
import { prescribeCheckinStyles as styles } from './PrescribeCheckinDialog.styles';
import type { CheckinReminderFieldsProps } from './PrescribeCheckinDialog.types';

const HORARIO_OPTIONS = LEMBRETE_HORARIOS.map((horario) => ({ id: horario, label: horario }));
const REPETIR_OPTIONS = LEMBRETE_REPETIR_OPTIONS.map((hours) => ({
  id: String(hours),
  label: lembreteRepetirLabel(hours),
}));
const MAX_OPTIONS = LEMBRETE_MAX_OPTIONS.map((max) => ({
  id: String(max),
  label: lembreteMaxLabel(max),
}));

export function CheckinReminderFields({ lembrete, onChange }: CheckinReminderFieldsProps) {
  return (
    <>
      <div className={styles.pillRow}>
        <CheckinPillSelect
          ariaLabel="Horário do lembrete"
          triggerLabel={lembreteHorarioLabel(lembrete)}
          options={HORARIO_OPTIONS}
          leading={<Bell className={styles.pillIcon} aria-hidden />}
          onSelect={(horario) => onChange({ ...lembrete, horario })}
        />
        <CheckinPillSelect
          ariaLabel="Repetição do lembrete"
          triggerLabel={lembreteRepetirLabel(lembrete.repetirACadaH)}
          options={REPETIR_OPTIONS}
          onSelect={(id) => onChange({ ...lembrete, repetirACadaH: Number(id) })}
        />
        <CheckinPillSelect
          ariaLabel="Máximo de lembretes por dia"
          triggerLabel={lembreteMaxLabel(lembrete.maxPorDia)}
          options={MAX_OPTIONS}
          onSelect={(id) => onChange({ ...lembrete, maxPorDia: Number(id) })}
        />
      </div>
      <p className={styles.hint}>{LEMBRETE_HINT}</p>
    </>
  );
}
