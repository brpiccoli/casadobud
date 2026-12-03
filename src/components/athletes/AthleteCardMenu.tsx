import { Ellipsis } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { athleteCardsStyles as styles } from './AthleteCards.styles';
import type { AthleteCardMenuProps } from './AthleteCards.types';

export function AthleteCardMenu({ cardTitle, caption, items }: AthleteCardMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="quiet"
          size="icon-xs"
          className="-mr-1"
          aria-label={`Opções · ${cardTitle}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {caption ? <p className={styles.menuCaption}>{caption}</p> : null}
        {items.map((item) => (
          <DropdownMenuItem key={item.id} onSelect={item.onSelect}>
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
