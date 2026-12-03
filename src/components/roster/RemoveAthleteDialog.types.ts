export interface RemoveAthleteDialogProps {
  open: boolean;
  athleteName: string | null;
  listNoun: 'elenco' | 'lista';
  institutionLabel: string;
  isRemoving: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}
