import { Mail } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { formatSelectedCount } from '@/features/roster/roster.utils';

import { RosterCategoryPicker } from './RosterCategoryPicker';
import { rosterActionBarStyles as styles } from './RosterActionBar.styles';
import type { RosterActionBarProps } from './RosterActionBar.types';

export function RosterActionBar({
  count,
  categories,
  showSmhat,
  createGroupLabel,
  defineGroupLabel,
  onSendSmhat,
  onSelectCategory,
  onCreateCategory,
  onClear,
}: RosterActionBarProps) {
  if (count === 0) return null;

  return (
    <div className={styles.root} role="region" aria-label="Ações para os selecionados">
      <span className={styles.count} aria-live="polite">
        {formatSelectedCount(count)}
      </span>
      <span className={styles.separator} aria-hidden>
        ·
      </span>
      {showSmhat ? (
        <Button size="sm" className={styles.action} onClick={onSendSmhat}>
          <Mail aria-hidden />
          Enviar pesquisa SMHAT2
        </Button>
      ) : null}
      <RosterCategoryPicker
        value={null}
        options={categories}
        variant="bar"
        label={defineGroupLabel}
        ariaLabel={defineGroupLabel}
        creatableLabel={createGroupLabel}
        onSelect={onSelectCategory}
        onCreate={onCreateCategory}
      />
      <Button variant="quiet" size="sm" onClick={onClear}>
        Limpar
      </Button>
    </div>
  );
}
