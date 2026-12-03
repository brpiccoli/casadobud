import { Plus, X } from 'lucide-react';

import {
  CHECKIN_SCALE_LABEL,
  CUSTOM_ITEM_MAX_LENGTH,
  CUSTOM_MODELO_MAX_ITEMS,
} from '@/features/checkins/checkins.constants';

import { prescribeCheckinStyles as styles } from './PrescribeCheckinDialog.styles';
import type { CheckinItemsEditorProps } from './PrescribeCheckinDialog.types';

const PLACEHOLDERS = [
  'Ex.: Dor no joelho hoje',
  'Ex.: Confiança para treinar',
  'Ex.: Sono',
  'Ex.: Cansaço nas pernas',
];

export function CheckinItemsEditor({ itens, onChange }: CheckinItemsEditorProps) {
  const canAdd = itens.length < CUSTOM_MODELO_MAX_ITEMS;
  const canRemove = itens.length > 1;

  return (
    <div className={styles.itemList}>
      {itens.map((item, index) => (
        <div key={index} className={styles.itemRow}>
          <span className={styles.itemIndex} aria-hidden>
            {index + 1}
          </span>
          <input
            className={styles.itemInput}
            value={item}
            maxLength={CUSTOM_ITEM_MAX_LENGTH}
            placeholder={PLACEHOLDERS[index] ?? 'Escreva o item'}
            aria-label={`Item ${index + 1}`}
            onChange={(event) =>
              onChange(
                itens.map((current, position) =>
                  position === index ? event.target.value : current,
                ),
              )
            }
          />
          <span className={styles.itemScale}>{CHECKIN_SCALE_LABEL}</span>
          <button
            type="button"
            className={styles.itemRemove}
            aria-label={`Remover item ${index + 1}`}
            disabled={!canRemove}
            onClick={() => onChange(itens.filter((_, position) => position !== index))}
          >
            <X aria-hidden />
          </button>
        </div>
      ))}
      <button
        type="button"
        className={styles.addItem}
        disabled={!canAdd}
        onClick={() => onChange([...itens, ''])}
      >
        <Plus aria-hidden />
        Adicionar item (até {CUSTOM_MODELO_MAX_ITEMS})
      </button>
    </div>
  );
}
