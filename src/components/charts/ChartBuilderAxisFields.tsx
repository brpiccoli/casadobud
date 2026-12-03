import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { AXIS_LABEL_MAX_LENGTH } from '@/features/bud/bud.constants';
import { needsAxes } from '@/features/bud/graphSpec.axes';
import { cn } from '@/lib/utils';

import { chartBuilderAxisFieldsStyles as styles } from './ChartBuilderAxisFields.styles';
import type { AxisFieldProps, ChartBuilderAxisFieldsProps } from './ChartBuilderAxisFields.types';

function AxisField({ id, label, value, onCommit }: AxisFieldProps) {
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);

  const commit = () => {
    const next = draft.trim();
    if (!next) {
      setDraft(value);
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setDraft(next);
    if (next !== value) onCommit(next);
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <Input
        id={id}
        value={draft}
        maxLength={AXIS_LABEL_MAX_LENGTH}
        aria-invalid={invalid}
        className={styles.input}
        onChange={(event) => {
          setDraft(event.target.value);
          setInvalid(false);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      {invalid ? <p className={styles.error}>Dê um nome ao eixo.</p> : null}
    </div>
  );
}

export function ChartBuilderAxisFields({ spec, onPatch, className }: ChartBuilderAxisFieldsProps) {
  if (!needsAxes(spec.tipo)) return null;

  const x = spec.eixo_x?.rotulo ?? '';
  const y = spec.eixo_y?.rotulo ?? '';

  return (
    <div className={cn(styles.root, className)}>
      <AxisField
        key={`x-${x}`}
        id="chart-axis-x"
        label="Nome do eixo horizontal"
        value={x}
        onCommit={(rotulo) => onPatch({ eixo_x: { rotulo } })}
      />
      <AxisField
        key={`y-${y}`}
        id="chart-axis-y"
        label="Nome do eixo vertical"
        value={y}
        onCommit={(rotulo) => onPatch({ eixo_y: { rotulo } })}
      />
    </div>
  );
}
