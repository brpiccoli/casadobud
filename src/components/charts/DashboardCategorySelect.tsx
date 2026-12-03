import { Calendar, ChevronDown } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { categoryFilterLabel } from '@/features/charts/charts.utils';

import { dashboardCategorySelectStyles as styles } from './DashboardCategorySelect.styles';
import type { DashboardCategorySelectProps } from './ChartCard.types';

export function DashboardCategorySelect({
  options,
  value,
  onChange,
  readOnly = false,
}: DashboardCategorySelectProps) {
  const label = `Categoria · ${categoryFilterLabel(value)}`;

  if (readOnly) {
    return (
      <Chip disabled aria-label={label}>
        <Calendar />
        {label}
      </Chip>
    );
  }

  const toggle = (category: string) => {
    onChange?.(
      value.includes(category) ? value.filter((item) => item !== category) : [...value, category],
    );
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Chip aria-label={label}>
          <Calendar />
          {label}
          <ChevronDown />
        </Chip>
      </PopoverTrigger>
      <PopoverContent align="end" className={styles.content}>
        {options.length === 0 ? (
          <p className={styles.empty}>Crie categorias no Elenco para filtrar o dashboard.</p>
        ) : (
          <div className={styles.list} role="group" aria-label="Categorias">
            {options.map((category) => (
              <label key={category} className={styles.option}>
                <Checkbox
                  checked={value.includes(category)}
                  onCheckedChange={() => toggle(category)}
                />
                {category}
              </label>
            ))}
          </div>
        )}
        <div className={styles.divider} role="separator" />
        <button
          type="button"
          className={styles.clear}
          disabled={value.length === 0}
          onClick={() => onChange?.([])}
        >
          Mostrar todas as categorias
        </button>
      </PopoverContent>
    </Popover>
  );
}
