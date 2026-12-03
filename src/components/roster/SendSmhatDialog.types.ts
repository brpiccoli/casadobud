import type {
  RosterAthlete,
  SendSmhatInput,
  SmhatRecipientScope,
} from '@/features/roster/roster.types';

export interface SendSmhatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  athletes: RosterAthlete[];
  selectedIds: string[];
  initialScope: SmhatRecipientScope;
  institutionLabel: string;
  rosterLabel: string;
  isSending: boolean;
  now: Date;
  onSend: (input: SendSmhatInput) => void;
}

export type SendSmhatFormProps = Omit<SendSmhatDialogProps, 'open' | 'onOpenChange'> & {
  onCancel: () => void;
};
