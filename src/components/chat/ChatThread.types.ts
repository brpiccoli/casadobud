import type { BudChatMessage, GraphDraft } from '@/features/bud/bud.engine.types';

export interface ChatThreadProps {
  messages: BudChatMessage[];
  drafts: Record<string, GraphDraft>;
  onOpenGraph: (graphId: string) => void;
  onSaveGraph?: (graphId: string) => void;
  onRetry?: () => void;
  onPickAlternative?: (request: string) => void;
  onConfirmClinical?: (messageId: string) => void;
  onCancelClinical?: (messageId: string) => void;
  /** Incrementa a cada envio: força scroll ao fim (#29). */
  scrollToEndToken?: number;
}

export interface ChatThreadMessageProps {
  message: BudChatMessage;
  drafts: Record<string, GraphDraft>;
  onOpenGraph: (graphId: string) => void;
  onSaveGraph?: (graphId: string) => void;
  onRetry?: () => void;
  onPickAlternative?: (request: string) => void;
  onConfirmClinical?: (messageId: string) => void;
  onCancelClinical?: (messageId: string) => void;
}
