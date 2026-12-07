import type { BudChatClinicalAction } from '@/features/bud/bud.engine.types';

export interface ChatClinicalActionProps {
  action: BudChatClinicalAction;
  onConfirm: () => void;
  onCancel: () => void;
  onRetry?: () => void;
}
