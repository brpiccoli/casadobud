import { CalendarDays, ChevronDown } from 'lucide-react';

import { Chip } from '@/components/ui/chip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { buildStartDateOptions, startPillLabel } from '@/features/checkins/checkins.utils';

import { prescribeCheckinStyles as styles } from './PrescribeCheckinDialog.styles';
import type { CheckinStartFieldProps } from './PrescribeCheckinDialog.types';

export function CheckinStartField({ now, dateId, time, onChange }: CheckinStartFieldProps) {
  const dateOptions = buildStartDateOptions(now);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={styles.pill}
          aria-label={`Início: ${startPillLabel(dateId, time, now)}`}
        >
          <CalendarDays className={styles.pillIcon} aria-hidden />
          {startPillLabel(dateId, time, now)}
          <ChevronDown className={styles.pillChevron} aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={styles.startPopover}>
        <p className={styles.startLabel}>Dia</p>
        <div className={styles.startDates}>
          {dateOptions.map((option) => (
            <Chip
              key={option.id}
              size="sm"
              selected={dateId === option.id}
              aria-pressed={dateId === option.id}
              onClick={() => onChange({ dateId: option.id, time })}
            >
              {option.label}
            </Chip>
          ))}
        </div>
        <p className={styles.startLabel}>Horário</p>
        <input
          type="time"
          className={styles.timeInput}
          value={time}
          aria-label="Horário de início"
          onChange={(event) => onChange({ dateId, time: event.target.value })}
        />
      </PopoverContent>
    </Popover>
  );
}
