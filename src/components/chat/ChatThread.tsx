import { useLayoutEffect, useState, useRef } from 'react';
import { ArrowDown, Check, Lock } from 'lucide-react';

import { Resumo } from '@/components/resumo';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { PLACEHOLDER_DATA_NOTICE } from '@/features/bud/bud.constants';
import { toDashboardChart } from '@/features/bud/graphSpec.utils';
import {
  CHAT_AUTOSCROLL_THRESHOLD_PX,
  CHAT_ERROR_REPLY,
  CHAT_NEW_MESSAGES_LABEL,
  CHAT_RETRY_LABEL,
} from '@/features/chat/chat.constants';
import { resolveGraphSpec, splitMessageParagraphs } from '@/features/chat/chat.utils';

import { ChatAttachmentChip } from './ChatAttachmentChip';
import { ChatClinicalAction } from './ChatClinicalAction';
import { ChatInlineChart } from './ChatInlineChart';
import { Digitando } from './Digitando';
import { chatThreadStyles as styles } from './ChatThread.styles';
import type { ChatThreadMessageProps, ChatThreadProps } from './ChatThread.types';

function BudAvatar() {
  return (
    <span className={styles.avatar} aria-hidden>
      b
    </span>
  );
}

function ChatThreadMessage({
  message,
  drafts,
  onOpenGraph,
  onSaveGraph,
  onRetry,
  onPickAlternative,
  onConfirmClinical,
  onCancelClinical,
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

  const bolhas =
    message.bolhas && message.bolhas.length > 0
      ? message.bolhas
      : splitMessageParagraphs(message.text);
  const visibleCount =
    message.visibleBolhaCount ??
    (message.status === 'done' ? bolhas.length : Math.max(bolhas.length, 0));
  const visibleBolhas = bolhas.slice(0, visibleCount);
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
  const alternatives = message.alternatives ?? [];
  const toolSteps = message.toolSteps ?? [];
  const isError =
    message.text.includes('Não consegui buscar') ||
    message.text.includes(CHAT_ERROR_REPLY) ||
    message.text.includes('Tive um problema');
  const awaitingNextBolha =
    message.status === 'streaming' &&
    bolhas.length > 0 &&
    visibleBolhas.length > 0 &&
    visibleBolhas.length < bolhas.length;
  const showingDigitando =
    message.status === 'streaming' &&
    Boolean(message.activeToolLabel || visibleBolhas.length === 0 || awaitingNextBolha);
  const showExtras =
    message.status === 'done' ||
    (visibleBolhas.length > 0 && visibleBolhas.length === bolhas.length);

  if (
    !message.text.trim() &&
    charts.length === 0 &&
    !message.resumo &&
    !message.clinicalAction &&
    toolSteps.length === 0 &&
    !showingDigitando
  ) {
    return null;
  }

  const firstContentIsDigitando = showingDigitando && visibleBolhas.length === 0;
  const firstContentIsBolha = visibleBolhas.length > 0;
  const avatarOnDigitando = firstContentIsDigitando;
  const avatarOnFirstBolha = !avatarOnDigitando && firstContentIsBolha;

  return (
    <li className={styles.budGroup}>
      {toolSteps
        .filter((step) => step.done)
        .map((step) => (
          <div key={step.id} className={styles.budRow}>
            <span className={styles.avatarSpacer} aria-hidden />
            <p className={styles.toolDone}>
              <Check className={styles.toolDoneIcon} aria-hidden />
              {step.rotulo}
            </p>
          </div>
        ))}

      {firstContentIsDigitando ? (
        <div className={styles.budRow}>
          {avatarOnDigitando ? <BudAvatar /> : <span className={styles.avatarSpacer} aria-hidden />}
          <Digitando
            variant={message.activeToolLabel ? 'com_rotulo' : 'sozinho'}
            rotulo={message.activeToolLabel ?? undefined}
          />
        </div>
      ) : null}

      {visibleBolhas.slice(0, message.resumo ? 1 : undefined).map((bolha, index) => (
        <div key={`${message.id}-bolha-${index}`} className={styles.budRow}>
          {avatarOnFirstBolha && index === 0 ? (
            <BudAvatar />
          ) : (
            <span className={styles.avatarSpacer} aria-hidden />
          )}
          <p className={styles.bubble}>
            {bolha}
            {message.status === 'streaming' &&
            index === visibleBolhas.length - 1 &&
            !message.resumo &&
            !awaitingNextBolha &&
            !message.activeToolLabel ? (
              <span className={styles.caret} aria-hidden />
            ) : null}
          </p>
        </div>
      ))}

      {showExtras && message.resumo ? (
        <div className={styles.budRow}>
          <span className={styles.avatarSpacer} aria-hidden />
          <div className={styles.resumo}>
            <Resumo spec={message.resumo} />
          </div>
        </div>
      ) : null}

      {message.resumo
        ? visibleBolhas.slice(1).map((bolha, index) => (
            <div key={`${message.id}-bolha-tail-${index}`} className={styles.budRow}>
              <span className={styles.avatarSpacer} aria-hidden />
              <p className={styles.bubble}>
                {bolha}
                {message.status === 'streaming' &&
                index === visibleBolhas.slice(1).length - 1 &&
                !awaitingNextBolha &&
                !message.activeToolLabel ? (
                  <span className={styles.caret} aria-hidden />
                ) : null}
              </p>
            </div>
          ))
        : null}

      {awaitingNextBolha ||
      (showingDigitando && visibleBolhas.length > 0 && message.activeToolLabel) ? (
        <div className={styles.budRow}>
          <span className={styles.avatarSpacer} aria-hidden />
          <Digitando
            variant={message.activeToolLabel ? 'com_rotulo' : 'sozinho'}
            rotulo={message.activeToolLabel ?? undefined}
          />
        </div>
      ) : null}

      {showExtras && charts.length > 0 ? (
        <div className={styles.budRow}>
          <span className={styles.avatarSpacer} aria-hidden />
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
        </div>
      ) : null}

      {showExtras && message.clinicalAction ? (
        <div className={styles.budRow}>
          <span className={styles.avatarSpacer} aria-hidden />
          <ChatClinicalAction
            action={message.clinicalAction}
            onConfirm={() => onConfirmClinical?.(message.id)}
            onCancel={() => onCancelClinical?.(message.id)}
            onRetry={() => onConfirmClinical?.(message.id)}
          />
        </div>
      ) : null}

      {showExtras && alternatives.length > 0 && onPickAlternative ? (
        <div className={styles.budRow}>
          <span className={styles.avatarSpacer} aria-hidden />
          <ul className={styles.alternatives} aria-label="Alternativas">
            {alternatives.map(({ rotulo, pedido }) => (
              <li key={rotulo}>
                <Chip size="sm" onClick={() => onPickAlternative(pedido)}>
                  {rotulo}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {showExtras && message.anexoLido?.disclaimer ? (
        <div className={styles.budRow}>
          <span className={styles.avatarSpacer} aria-hidden />
          <p className={styles.anexoDisclaimer}>
            <Lock className="size-3 shrink-0" aria-hidden />
            {message.anexoLido.disclaimer}
          </p>
        </div>
      ) : null}

      {showExtras && isError && onRetry ? (
        <div className={styles.budRow}>
          <span className={styles.avatarSpacer} aria-hidden />
          <Button variant="ghost" size="sm" onClick={onRetry}>
            {CHAT_RETRY_LABEL}
          </Button>
        </div>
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
  onConfirmClinical,
  onCancelClinical,
  scrollToEndToken = 0,
}: ChatThreadProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const [showJump, setShowJump] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || scrollToEndToken <= 0) return;
    stickToBottomRef.current = true;
    root.scrollTo({ top: root.scrollHeight, behavior: 'smooth' });
    setShowJump(false);
  }, [scrollToEndToken]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // #29: envio já forçou stick via scrollToEndToken; aqui só reage a bolhas do Bud.
    if (stickToBottomRef.current) {
      root.scrollTo({ top: root.scrollHeight, behavior: 'smooth' });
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
    root.scrollTo({ top: root.scrollHeight, behavior: 'smooth' });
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
              onConfirmClinical={onConfirmClinical}
              onCancelClinical={onCancelClinical}
            />
          ))}
        </ol>
      </div>
      <div className={styles.fade} aria-hidden />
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
