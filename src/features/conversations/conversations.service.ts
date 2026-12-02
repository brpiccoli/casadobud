import { readStoredConversations, writeStoredConversations } from './conversations.storage';
import type { StaffConversation } from './conversations.types';
import { removeConversation, upsertConversation } from './conversations.utils';

/**
 * Histórico do membro. Sem seed fixo de "Juventus"/elenco no código (card Shell).
 * TODO(Bruno): trocar por `casadobud.chat_conversa` + `fn_buscar_conversas` após migração.
 */
export async function fetchStaffConversations(userId: string): Promise<StaffConversation[]> {
  return readStoredConversations(userId).items;
}

export async function saveStaffConversation(
  userId: string,
  conversation: StaffConversation,
): Promise<StaffConversation> {
  const stored = readStoredConversations(userId);
  writeStoredConversations(userId, {
    ...stored,
    items: upsertConversation(stored.items, conversation),
    deletedIds: stored.deletedIds.filter((id) => id !== conversation.id),
  });
  return conversation;
}

export async function deleteStaffConversation(
  userId: string,
  conversationId: string,
): Promise<string> {
  const stored = readStoredConversations(userId);
  writeStoredConversations(userId, {
    ...stored,
    items: removeConversation(stored.items, conversationId),
    deletedIds: [...new Set([...stored.deletedIds, conversationId])],
  });
  return conversationId;
}
