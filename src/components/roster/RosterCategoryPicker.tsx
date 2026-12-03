import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MAX_CATEGORY_LENGTH } from '@/features/roster/roster.constants';
import { normalizeCategoryName } from '@/features/roster/roster.utils';

import {
  rosterCategoryOptionVariants,
  rosterCategoryPickerStyles as styles,
} from './RosterCategoryPicker.styles';
import type { RosterCategoryPickerProps } from './RosterCategoryPicker.types';

export function RosterCategoryPicker({
  value,
  options,
  variant,
  ariaLabel,
  label = 'Definir categoria',
  onSelect,
  onCreate,
  creatableLabel = 'Nova categoria',
}: RosterCategoryPickerProps) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState('');

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) return;
    setCreating(false);
    setDraft('');
  };

  const handleSelect = (categoria: string) => {
    handleOpenChange(false);
    if (categoria === value) return;
    onSelect(categoria);
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const name = normalizeCategoryName(draft);
    if (!name) return;
    handleOpenChange(false);
    onCreate(name);
  };

  const handleDraftKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    setCreating(false);
    setDraft('');
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        {variant === 'cell' ? (
          <button type="button" className={styles.cellTrigger} aria-label={ariaLabel}>
            {value}
            <ChevronDown aria-hidden />
          </button>
        ) : (
          <Button variant="ghost" size="sm" className={styles.barTrigger} aria-label={ariaLabel}>
            {label}
            <ChevronDown aria-hidden />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className={styles.content}>
        <div className={styles.list} role="listbox" aria-label={ariaLabel}>
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={option === value}
              className={rosterCategoryOptionVariants({ selected: option === value })}
              onClick={() => handleSelect(option)}
            >
              {option}
              {option === value ? <Check aria-hidden /> : null}
            </button>
          ))}
        </div>
        <div className={styles.divider} role="separator" />
        {creating ? (
          <form className={styles.createForm} onSubmit={handleCreate}>
            <Input
              autoFocus
              value={draft}
              maxLength={MAX_CATEGORY_LENGTH}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleDraftKeyDown}
              placeholder="Nome da categoria"
              aria-label="Nome da nova categoria"
              className={styles.createInput}
            />
            <p className={styles.createHint}>Enter para criar</p>
          </form>
        ) : (
          <button type="button" className={styles.createRow} onClick={() => setCreating(true)}>
            <Plus aria-hidden />
            {creatableLabel}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
