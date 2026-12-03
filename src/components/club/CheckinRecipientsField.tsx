import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CATEGORIA_LABELS, CATEGORIAS } from '@/features/checkins/checkins.constants';
import { recipientsLabel, resolveRecipients } from '@/features/checkins/checkins.utils';

import { prescribeCheckinStyles as styles } from './PrescribeCheckinDialog.styles';
import type { CheckinRecipientsFieldProps } from './PrescribeCheckinDialog.types';

const PICKER_PLACEHOLDER = 'Escolher atletas…';

export function CheckinRecipientsField({
  roster,
  alvo,
  initialParticipante,
  onChange,
}: CheckinRecipientsFieldProps) {
  const selectedIds = alvo.tipo === 'atletas' ? alvo.ids : [];
  const initialSelected =
    initialParticipante !== null &&
    alvo.tipo === 'atletas' &&
    alvo.ids.length === 1 &&
    alvo.ids[0] === initialParticipante.id;
  const pickerSelected = alvo.tipo === 'atletas' && !initialSelected;
  const pickerLabel =
    pickerSelected && selectedIds.length > 0
      ? recipientsLabel(resolveRecipients(alvo, roster))
      : PICKER_PLACEHOLDER;

  const toggleAthlete = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((current) => current !== id)
      : [...selectedIds, id];
    onChange({ tipo: 'atletas', ids: next });
  };

  return (
    <div className={styles.chips} role="group" aria-label="Para quem">
      {initialParticipante ? (
        <Chip
          size="sm"
          selected={initialSelected}
          aria-pressed={initialSelected}
          onClick={() => onChange({ tipo: 'atletas', ids: [initialParticipante.id] })}
        >
          {initialParticipante.nomeCurto}
        </Chip>
      ) : null}
      {CATEGORIAS.map((categoria) => {
        const selected = alvo.tipo === 'categoria' && alvo.categoria === categoria;
        return (
          <Chip
            key={categoria}
            size="sm"
            selected={selected}
            aria-pressed={selected}
            onClick={() => onChange({ tipo: 'categoria', categoria })}
          >
            {CATEGORIA_LABELS[categoria]}
          </Chip>
        );
      })}
      <Popover>
        <PopoverTrigger asChild>
          <Chip size="sm" selected={pickerSelected && selectedIds.length > 0}>
            {pickerLabel}
          </Chip>
        </PopoverTrigger>
        <PopoverContent align="start" className={styles.pickerPopover}>
          <div className={styles.pickerList}>
            {roster.map((athlete) => (
              <label key={athlete.id} className={styles.pickerRow}>
                <Checkbox
                  checked={selectedIds.includes(athlete.id)}
                  onCheckedChange={() => toggleAthlete(athlete.id)}
                  aria-label={athlete.nome}
                />
                <span className={styles.pickerName}>{athlete.nome}</span>
                <span className={styles.pickerMeta}>
                  {athlete.prescricaoAtiva ? 'check-in ativo' : athlete.categoria}
                </span>
              </label>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
