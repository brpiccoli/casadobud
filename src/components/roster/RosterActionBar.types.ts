export interface RosterActionBarProps {
  count: number;
  categories: string[];
  showSmhat: boolean;
  createGroupLabel: string;
  defineGroupLabel: string;
  onSendSmhat: () => void;
  onSelectCategory: (categoria: string) => void;
  onCreateCategory: (categoria: string) => void;
  onClear: () => void;
}
