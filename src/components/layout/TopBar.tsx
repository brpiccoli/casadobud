import { PanelLeft } from 'lucide-react';

import { BudWordmark } from '@/components/brand/BudWordmark';
import { Button } from '@/components/ui/button';

import { topBarStyles as styles } from './AppLayout.styles';
import type { TopBarProps } from './TopBar.types';

/** Cabeçalho com sidebar recolhida: sem ícone de nova conversa (card Shell). */
export function TopBar({ menuLabel, onOpenMenu }: TopBarProps) {
  return (
    <header className={styles.root}>
      <Button
        variant="quiet"
        size="icon-sm"
        className={styles.button}
        onClick={onOpenMenu}
        aria-label={menuLabel}
      >
        <PanelLeft />
      </Button>
      <BudWordmark size="sm" className={styles.wordmark} />
      <span aria-hidden className="size-8" />
    </header>
  );
}
