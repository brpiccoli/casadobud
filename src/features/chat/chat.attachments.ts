import type { BudBrainAttachment } from '@/features/bud/bud.engine.types';

import type { ChatAttachment } from './chat.types';

export const CHAT_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export const CHAT_ATTACHMENT_MAX_COUNT = 4;

export const CHAT_ATTACHMENT_MIMES: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
];

export type ChatAttachmentRejection = 'tipo' | 'tamanho' | 'quantidade';

export const CHAT_ATTACHMENT_REJECTION_MESSAGES: Record<ChatAttachmentRejection, string> = {
  tipo: 'Esse formato não dá. Envie uma imagem (PNG, JPG, WEBP ou GIF) ou um PDF.',
  tamanho: 'Esse arquivo passa de 10 MB. Envie um menor.',
  quantidade: 'Dá para anexar até 4 arquivos por mensagem.',
};

export const CHAT_ATTACHMENT_UPLOAD_ERROR =
  'Não consegui enviar o anexo. Tenta de novo em instantes.';

export class ChatAttachmentUploadError extends Error {
  constructor() {
    super(CHAT_ATTACHMENT_UPLOAD_ERROR);
    this.name = 'ChatAttachmentUploadError';
  }
}

export function validateAttachmentFile(file: File): ChatAttachmentRejection | null {
  if (!CHAT_ATTACHMENT_MIMES.includes(file.type)) return 'tipo';
  if (file.size > CHAT_ATTACHMENT_MAX_BYTES) return 'tamanho';
  return null;
}

export function sanitizeAttachmentName(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .slice(-80);
  return cleaned.length > 0 ? cleaned : 'anexo';
}

export function buildAttachmentPath(userId: string, attachmentId: string, name: string): string {
  return `${userId}/${attachmentId}-${sanitizeAttachmentName(name)}`;
}

export type UploadAttachment = (file: File, storagePath: string) => Promise<void>;

export async function uploadChatAttachments(
  userId: string,
  attachments: ChatAttachment[],
  upload: UploadAttachment | undefined,
): Promise<BudBrainAttachment[]> {
  if (!upload) return [];
  const withFile = attachments.filter(
    (attachment): attachment is ChatAttachment & { file: File } => attachment.file instanceof File,
  );

  try {
    return await Promise.all(
      withFile.map(async ({ id, name, file }) => {
        const storagePath = buildAttachmentPath(userId, id, name);
        await upload(file, storagePath);
        return { id, name, mime: file.type, storagePath };
      }),
    );
  } catch {
    throw new ChatAttachmentUploadError();
  }
}
