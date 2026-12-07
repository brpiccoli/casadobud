import { ChartColumn, File, Image, MessageCircle, Sparkles, type LucideIcon } from 'lucide-react';

import type { BudAttachmentKind } from '@/features/bud/bud.engine.types';
import type { InstituicaoTipo } from '@/features/vocabulary/vocabulary.types';

import type { ChatAttachmentOption, ChatSuggestion } from './chat.types';

/** Sugestões do empty state · variam por trilha/papel (card Chat · Decidido 10/11). */
export const CHAT_SUGGESTIONS_CLUBE: ChatSuggestion[] = [
  { id: 'ansiedade', label: 'Como está o {conjunto} em ansiedade?', icon: Sparkles },
  { id: 'precisa', label: 'Quem precisa de mim hoje?', icon: MessageCircle },
  { id: 'semaforo', label: 'Monta o semáforo de bem-estar', icon: ChartColumn },
];

export const CHAT_SUGGESTIONS_INSTITUICAO: ChatSuggestion[] = [
  { id: 'saude', label: 'Como está a saúde do {grupo} nos últimos 30 dias?', icon: Sparkles },
  { id: 'precisa', label: 'Quem precisa de mim hoje?', icon: MessageCircle },
  { id: 'pesquisa', label: 'Quem ainda não respondeu a pesquisa de saúde?', icon: ChartColumn },
];

export const CHAT_SUGGESTIONS_GESTAO: ChatSuggestion[] = [
  { id: 'uso', label: 'Como está o uso do Bud no mês?', icon: Sparkles },
  { id: 'atraso', label: 'Quem está sem pesquisa há mais tempo?', icon: MessageCircle },
  { id: 'saude-mes', label: 'Mostra a saúde do grupo em outubro', icon: ChartColumn },
];

/** @deprecated Prefer suggestionsForContext — fallback clube. */
export const CHAT_SUGGESTIONS = CHAT_SUGGESTIONS_CLUBE;

export function suggestionsForContext(input: {
  tipo: InstituicaoTipo;
  papel: 'psicologo' | 'gestao' | 'admin_instituicao';
}): ChatSuggestion[] {
  if (input.papel === 'gestao' || input.papel === 'admin_instituicao') {
    return CHAT_SUGGESTIONS_GESTAO;
  }
  if (input.tipo === 'clube') return CHAT_SUGGESTIONS_CLUBE;
  return CHAT_SUGGESTIONS_INSTITUICAO;
}

export const CHAT_EMPTY_TITLE = 'O que você tem em mente?';

export const CHAT_DICTATION_TITLE = 'Pode falar.';

export const CHAT_DISCLAIMER = 'O Bud pode errar; confira os dados antes de decidir';

export const CHAT_GRAPH_TAG = 'Gráfico';

export const CHAT_OPEN_IN_CHARTS = 'Abrir nos Gráficos';

export const CHAT_SAVE_GRAPH = 'Salvar';

export const CHAT_REDIRECTING_LABEL = 'Redirecionando para Gráficos';

export const CHAT_NEW_MESSAGES_LABEL = 'Novas mensagens';

export const CHAT_MENU_RENAME = 'Renomear conversa';

export const CHAT_MENU_GRAPHS = 'Ver gráficos criados aqui';

export const CHAT_MENU_DELETE = 'Excluir conversa';

export const CHAT_NO_GRAPHS_MESSAGE = 'Esta conversa ainda não criou gráficos.';

export const CHAT_RENAME_MAX_LENGTH = 80;

export const CHAT_FILE_ATTACHMENT_OPTIONS: ChatAttachmentOption[] = [
  { kind: 'image', label: 'Foto ou imagem', icon: Image, accept: 'image/*' },
  { kind: 'file', label: 'Arquivo', icon: File, accept: 'application/pdf,.pdf' },
];

export const CHAT_ATTACHMENT_ICONS: Record<BudAttachmentKind, LucideIcon> = {
  image: Image,
  file: File,
  companion: ChartColumn,
};

export const CHAT_STREAM_DELAY_MS = 28;

export const CHAT_ENDPOINT_PATH = '/functions/v1/casadobud-chat';

export const CHAT_ATTACHMENTS_BUCKET = 'casadobud-anexos';

export const CHAT_TITLE_MAX_LENGTH = 48;

export const CHAT_PREVIEW_MAX_LENGTH = 120;

export const CHAT_AUTOSCROLL_THRESHOLD_PX = 120;

export const CHAT_ERROR_REPLY = 'Não consegui buscar esse dado agora. Tente de novo.';

export const CHAT_RETRY_LABEL = 'Tentar de novo';

export const CHAT_ANEXO_DISCLAIMER =
  'O anexo vale só nesta conversa e não vira dado de saúde.';

export const CHAT_ANEXO_PERGUNTA = 'O que você quer ver com isso?';

export const CHAT_CLINICAL_BADGE = 'Ação clínica · aguarda confirmação';

export const CHAT_CLINICAL_CONFIRM = 'Confirmar e prescrever';

export const CHAT_CLINICAL_CANCEL = 'Cancelar';

export const CHAT_CLINICAL_EXPIRED = 'A ação expirou; peça de novo';

export const CHAT_CLINICAL_ERROR = 'Não consegui confirmar agora. Tente de novo.';

export const CHAT_CLINICAL_UNAVAILABLE =
  'Confirmar ação clínica fica disponível quando o serviço estiver conectado.';

export const DICTATION_WAVEFORM_SLOTS = 56;

export const DICTATION_SAMPLE_INTERVAL_MS = 90;

export const DICTATION_STOP_TIMEOUT_MS = 1500;

export const DICTATION_LANGUAGE = 'pt-BR';

export const DICTATION_MESSAGES = {
  unsupported: 'Seu navegador não tem ditado por voz. Tente no Chrome, Edge ou Safari.',
  denied: 'Libere o microfone no navegador.',
  empty: 'Não captei nenhuma fala. Tenta de novo?',
} as const;
