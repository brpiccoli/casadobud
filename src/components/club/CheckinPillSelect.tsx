import { ChevronDown } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { prescribeCheckinStyles as styles } from './PrescribeCheckinDialog.styles';
import type { CheckinPillSelectProps } from './PrescribeCheckinDialog.types';

export function CheckinPillSelect({
  ariaLabel,
  triggerLabel,
  options,
  onSelect,
  leading,
}: CheckinPillSelectProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={styles.pill} aria-label={`${ariaLabel}: ${triggerLabel}`}>
          {leading}
          {triggerLabel}
          <ChevronDown className={styles.pillChevron} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className={styles.menuList}>
        {options.map((option) => (
          <DropdownMenuItem
            key={option.id}
            className={styles.menuItem}
            onSelect={() => onSelect(option.id)}
          >
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
