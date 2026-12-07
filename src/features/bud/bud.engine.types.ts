import type { ResumoSpec } from '@/features/resumo/resumo.types';

import type {
  BudRefusalAlternative,
  BudToolCall,
  BudToolOutcome,
  GraphSpec,
  PendingConfirmation,
  SessionContext,
} from './bud.types';

export type BudTranscriptItem =
  | { type: 'user'; text: string }
  | { type: 'bud'; text: string }
  | { type: 'tool_call'; call: BudToolCall }
  | { type: 'tool_result'; callId: string; outcome: BudToolOutcome };

export interface BudBrainAttachment {
  id: string;
  name: string;
  mime: string;
  storagePath: string;
}

export interface BudBrainInput {
  systemPrompt: string;
  context: SessionContext;
  transcript: BudTranscriptItem[];
  attachments?: BudBrainAttachment[];
  turnId?: string;
  conversationId?: string;
  round?: number;
  onTextDelta?: (delta: string) => void;
  /** Emite tool.inicio ao vivo (SSE) para Digitando com rótulo leigo. */
  onToolStart?: (call: BudToolCall, rotulo?: string) => void;
}

export interface BudBrainStep {
  text: string;
  toolCalls: BudToolCall[];
  streamed?: boolean;
}

export interface BudBrain {
  step: (input: BudBrainInput) => Promise<BudBrainStep>;
  finalRound?: boolean;
}

export interface BudToolExecutor {
  execute: (call: BudToolCall, context: SessionContext) => Promise<BudToolOutcome>;
  getActiveSpec: (graphId: string) => GraphSpec | null;
}

export interface BudTurnResult {
  text: string;
  bolhas?: string[];
  graphIds: string[];
  openBuilderGraphId: string | null;
  pendingConfirmation: PendingConfirmation | null;
  savedGraphId: string | null;
  discardedGraphId: string | null;
  voiceAnswer: 'salvo' | 'ajustando' | null;
  alternatives: BudRefusalAlternative[];
  resumo?: ResumoSpec;
  context: SessionContext;
  transcript: BudTranscriptItem[];
}

export type BudTurnEvent =
  | { type: 'text_delta'; delta: string }
  | { type: 'bolha'; indice: number; texto: string }
  | { type: 'tool_call'; call: BudToolCall; rotulo?: string }
  | { type: 'tool_result'; call: BudToolCall; outcome: BudToolOutcome }
  | { type: 'done'; result: BudTurnResult };

export type GraphDraftStatus = 'draft' | 'saved' | 'discarded';

export type GraphDraftSource = 'chat' | 'dashboard' | 'voice';

export interface GraphDraft {
  id: string;
  versions: GraphSpec[];
  versionLabels: string[];
  activeIndex: number;
  titleLocked: boolean;
  status: GraphDraftStatus;
  source: GraphDraftSource;
  dashboardChartId: string | null;
}

export type BudMessageRole = 'user' | 'bud';

export type BudAttachmentKind = 'image' | 'file' | 'companion';

export interface BudMessageAttachment {
  id: string;
  kind: BudAttachmentKind;
  name: string;
}

export interface BudChatToolStep {
  id: string;
  rotulo: string;
  done: boolean;
}

export interface BudChatClinicalAction {
  acao: 'prescrever_checkin' | 'registrar_intervencao';
  acaoId: string;
  titulo: string;
  resumo: string;
  preview: string;
  status: 'pending' | 'loading' | 'expired' | 'error' | 'done';
  expiresAt?: string;
  errorKind?: 'unavailable' | 'error';
}

export interface BudChatAnexoLido {
  resumo: string;
  pergunta?: string;
  opcoes?: BudRefusalAlternative[];
  disclaimer: string;
}

export interface BudChatMessage {
  id: string;
  role: BudMessageRole;
  text: string;
  /** Divisão persistida da resposta (até 3); não recalcular no histórico. */
  bolhas?: string[];
  /** Quantas bolhas já reveladas na animação (streaming/reveal). */
  visibleBolhaCount?: number;
  status: 'streaming' | 'done';
  graphIds: string[];
  redirectGraphId: string | null;
  confirmationGraphId: string | null;
  attachments?: BudMessageAttachment[];
  alternatives?: BudRefusalAlternative[];
  graphVersionIndexes?: Record<string, number>;
  toolSteps?: BudChatToolStep[];
  activeToolLabel?: string | null;
  resumo?: ResumoSpec;
  clinicalAction?: BudChatClinicalAction;
  anexoLido?: BudChatAnexoLido;
}

export interface BudThread {
  messages: BudChatMessage[];
  transcript: BudTranscriptItem[];
  focusGraphId: string | null;
  pendingConfirmation: PendingConfirmation | null;
}

export interface BudState {
  drafts: Record<string, GraphDraft>;
  threads: Record<string, BudThread>;
}
