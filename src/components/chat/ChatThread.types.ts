import type { BudChatMessage, GraphDraft } from '@/features/bud/bud.engine.types';

export interface ChatThreadProps {
  messages: BudChatMessage[];
  drafts: Record<string, GraphDraft>;
  onOpenGraph: (graphId: string) => void;
  onSaveGraph?: (graphId: string) => void;
  onRetry?: () => void;
  onPickAlternative?: (request: string) => void;
}

export interface ChatThreadMessageProps {
  message: BudChatMessage;
  drafts: Record<string, GraphDraft>;
  onOpenGraph: (graphId: string) => void;
  onSaveGraph?: (graphId: string) => void;
  onRetry?: () => void;
  onPickAlternative?: (request: string) => void;
}
