import { useLayoutEffect, useState, useRef } from 'react';
import { ArrowDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { PLACEHOLDER_DATA_NOTICE } from '@/features/bud/bud.constants';
import { toDashboardChart } from '@/features/bud/graphSpec.utils';
import {
  CHAT_AUTOSCROLL_THRESHOLD_PX,
  CHAT_NEW_MESSAGES_LABEL,
} from '@/features/chat/chat.constants';
import { resolveGraphSpec, splitMessageParagraphs } from '@/features/chat/chat.utils';

import { ChatAttachmentChip } from './ChatAttachmentChip';
import { ChatInlineChart } from './ChatInlineChart';
import { Digitando } from './Digitando';
import { chatThreadStyles as styles } from './ChatThread.styles';
import type { ChatThreadMessageProps, ChatThreadProps } from './ChatThread.types';

function ChatThreadMessage({
  message,
  drafts,
  onOpenGraph,
  onSaveGraph,
  onRetry,
  onPickAlternative,
}: ChatThreadMessageProps) {
  if (message.role === 'user') {
    const attachments = message.attachments ?? [];
    if (!message.text.trim() && attachments.length === 0) return null;

    return (
      <li className={styles.userBlock}>
        {attachments.length > 0 ? (
          <ul className={styles.userAttachments} aria-label="Anexos enviados">
            {attachments.map((attachment) => (
              <li key={attachment.id}>
                <ChatAttachmentChip attachment={attachment} />
              </li>
            ))}
          </ul>
        ) : null}
        {message.text.trim() ? <p className={styles.user}>{message.text}</p> : null}
      </li>
    );
  }

  const paragraphs = splitMessageParagraphs(message.text);
  const charts = message.graphIds.flatMap((graphId) => {
    const versionIndex = message.graphVersionIndexes?.[graphId];
    const spec = resolveGraphSpec(drafts, graphId, versionIndex);
    return spec
      ? [
          {
            chart: toDashboardChart(spec, { id: graphId, footer: PLACEHOLDER_DATA_NOTICE }),
            versionLabel: `v${(versionIndex ?? 0) + 1}`,
          },
        ]
      : [];
  });

  if (!message.text.trim() && charts.length === 0) {
    if (message.status === 'streaming') {
      return (
        <li className={styles.bud}>
          <Digitando variant="com_rotulo" rotulo="Montando a resposta" />
        </li>
      );
    }
    return null;
  }

  const alternatives = message.alternatives ?? [];
  const [lead, ...rest] = paragraphs;
  const isError =
    message.text.includes('Não consegui buscar') || message.text.includes('Tive um problema');

  return (
    <li className={styles.bud}>
      {lead ? (
        <p className={styles.budLead}>
          {lead}
          {message.status === 'streaming' && rest.length === 0 ? (
            <span className={styles.caret} aria-hidden />
          ) : null}
        </p>
      ) : null}
      {rest.map((paragraph, index) => (
        <p key={`${message.id}-${index}`} className={styles.budBody}>
          {paragraph}
          {message.status === 'streaming' && index === rest.length - 1 ? (
            <span className={styles.caret} aria-hidden />
          ) : null}
        </p>
      ))}
      {charts.length > 0 ? (
        <div className={styles.charts}>
          {charts.map(({ chart, versionLabel }) => (
            <ChatInlineChart
              key={chart.id}
              chart={chart}
              versionLabel={versionLabel}
              onOpen={() => onOpenGraph(chart.id)}
              onSave={onSaveGraph ? () => onSaveGraph(chart.id) : undefined}
            />
          ))}
        </div>
      ) : null}
      {alternatives.length > 0 && onPickAlternative && message.status === 'done' ? (
        <ul className={styles.alternatives} aria-label="Alternativas">
          {alternatives.map(({ rotulo, pedido }) => (
            <li key={rotulo}>
              <Chip size="sm" onClick={() => onPickAlternative(pedido)}>
                {rotulo}
              </Chip>
            </li>
          ))}
        </ul>
      ) : null}
      {isError && onRetry ? (
        <Button variant="ghost" size="sm" className="mt-2" onClick={onRetry}>
          Tentar de novo
        </Button>
      ) : null}
    </li>
  );
}

export function ChatThread({
  messages,
  drafts,
  onOpenGraph,
  onSaveGraph,
  onRetry,
  onPickAlternative,
}: ChatThreadProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const [showJump, setShowJump] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (stickToBottomRef.current) {
      root.scrollTop = root.scrollHeight;
      setShowJump(false);
      return;
    }
    setShowJump(true);
  }, [messages]);

  if (messages.length === 0) return <div className={styles.root} />;

  const jumpToBottom = () => {
    const root = rootRef.current;
    if (!root) return;
    stickToBottomRef.current = true;
    root.scrollTop = root.scrollHeight;
    setShowJump(false);
  };

  return (
    <div className={styles.wrap}>
      <div
        ref={rootRef}
        className={styles.root}
        onScroll={() => {
          const root = rootRef.current;
          if (!root) return;
          const nearBottom =
            root.scrollHeight - root.scrollTop - root.clientHeight < CHAT_AUTOSCROLL_THRESHOLD_PX;
          stickToBottomRef.current = nearBottom;
          if (nearBottom) setShowJump(false);
        }}
      >
        <ol className={styles.list} aria-label="Mensagens da conversa" aria-live="polite">
          {messages.map((message) => (
            <ChatThreadMessage
              key={message.id}
              message={message}
              drafts={drafts}
              onOpenGraph={onOpenGraph}
              onSaveGraph={onSaveGraph}
              onRetry={onRetry}
              onPickAlternative={onPickAlternative}
            />
          ))}
        </ol>
      </div>
      {showJump ? (
        <Button
          type="button"
          size="sm"
          className={styles.jump}
          onClick={jumpToBottom}
          aria-label={CHAT_NEW_MESSAGES_LABEL}
        >
          <ArrowDown />
          {CHAT_NEW_MESSAGES_LABEL}
        </Button>
      ) : null}
    </div>
  );
}
