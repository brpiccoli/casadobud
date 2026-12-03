export interface RosterCategoryPickerProps {
  value: string | null;
  options: string[];
  variant: 'cell' | 'bar';
  ariaLabel: string;
  label?: string;
  onSelect: (categoria: string) => void;
  onCreate: (categoria: string) => void;
  creatableLabel?: string;
}
