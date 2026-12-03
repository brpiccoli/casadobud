import { Chip } from '@/components/ui/chip';

import { prescribeCheckinStyles as styles } from './PrescribeCheckinDialog.styles';
import type { CheckinChoiceChipsProps } from './PrescribeCheckinDialog.types';

export function CheckinChoiceChips<TValue extends string | number>({
  ariaLabel,
  value,
  options,
  onChange,
}: CheckinChoiceChipsProps<TValue>) {
  return (
    <div className={styles.chips} role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <Chip
          key={option.id}
          size="sm"
          selected={value === option.id}
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}
