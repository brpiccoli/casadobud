import { useRef, type ChangeEvent } from 'react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { validateAttachmentFile } from '@/features/chat/chat.attachments';
import { CHAT_FILE_ATTACHMENT_OPTIONS } from '@/features/chat/chat.constants';
import type { ChatFileAttachmentKind } from '@/features/chat/chat.types';

import { chatAttachmentMenuStyles as styles } from './ChatComposer.styles';
import type { ChatAttachmentMenuProps } from './ChatComposer.types';

export function ChatAttachmentMenu({ onAdd, onReject, disabled = false }: ChatAttachmentMenuProps) {
  const inputRefs = useRef<Partial<Record<ChatFileAttachmentKind, HTMLInputElement | null>>>({});

  const handleFiles = (kind: ChatFileAttachmentKind) => (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    const accepted = files.filter((file) => {
      const rejection = validateAttachmentFile(file);
      if (rejection) onReject?.(rejection);
      return rejection === null;
    });
    if (accepted.length === 0) return;
    onAdd(accepted.map((file) => ({ id: crypto.randomUUID(), kind, name: file.name, file })));
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={disabled}>
          <Button
            type="button"
            variant="quiet"
            size="icon-sm"
            className={styles.trigger}
            aria-label="Adicionar anexo"
          >
            <Plus />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="start"
          alignOffset={-12}
          sideOffset={18}
          className={styles.content}
        >
          {CHAT_FILE_ATTACHMENT_OPTIONS.map(({ kind, label, icon: Icon }) => (
            <DropdownMenuItem
              key={kind}
              className={styles.item}
              onSelect={() => inputRefs.current[kind]?.click()}
            >
              <Icon />
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {CHAT_FILE_ATTACHMENT_OPTIONS.map(({ kind, label, accept }) => (
        <input
          key={kind}
          ref={(element) => {
            inputRefs.current[kind] = element;
          }}
          type="file"
          multiple
          accept={accept || undefined}
          className={styles.hiddenInput}
          tabIndex={-1}
          aria-label={label}
          onChange={handleFiles(kind)}
        />
      ))}
    </>
  );
}
