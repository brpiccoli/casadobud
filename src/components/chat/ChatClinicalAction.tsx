import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  CHAT_CLINICAL_BADGE,
  CHAT_CLINICAL_CANCEL,
  CHAT_CLINICAL_CONFIRM,
  CHAT_CLINICAL_ERROR,
  CHAT_CLINICAL_EXPIRED,
  CHAT_CLINICAL_UNAVAILABLE,
  CHAT_RETRY_LABEL,
} from '@/features/chat/chat.constants';

import { chatClinicalActionStyles as styles } from './ChatClinicalAction.styles';
import type { ChatClinicalActionProps } from './ChatClinicalAction.types';

function formatRemaining(expiresAt: string, now: number): string | null {
  const ms = new Date(expiresAt).getTime() - now;
  if (Number.isNaN(ms) || ms <= 0) return null;
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes >= 1) return `Expira em ${minutes} min`;
  return `Expira em ${seconds} s`;
}

export function ChatClinicalAction({
  action,
  onConfirm,
  onCancel,
  onRetry,
}: ChatClinicalActionProps) {
  const [now, setNow] = useState(() => Date.now());
  const expiredByTime = Boolean(
    action.expiresAt && new Date(action.expiresAt).getTime() <= now,
  );
  const status = action.status === 'pending' && expiredByTime ? 'expired' : action.status;
  const confirmLabel =
    action.acao === 'prescrever_checkin' ? CHAT_CLINICAL_CONFIRM : 'Confirmar e registrar';
  const remaining = action.expiresAt ? formatRemaining(action.expiresAt, now) : null;

  useEffect(() => {
    if (!action.expiresAt || status === 'done' || status === 'expired') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [action.expiresAt, status]);

  return (
    <div className={styles.root} role="group" aria-label={CHAT_CLINICAL_BADGE}>
      <div className={styles.header}>
        <span className={styles.badge}>{CHAT_CLINICAL_BADGE}</span>
        <p className={styles.title}>{action.titulo}</p>
      </div>
      {action.resumo ? <p className={styles.resumo}>{action.resumo}</p> : null}
      {action.preview ? <p className={styles.preview}>{action.preview}</p> : null}
      {status === 'pending' && remaining ? <p className={styles.expiry}>{remaining}</p> : null}
      {status === 'expired' ? <p className={styles.expired}>{CHAT_CLINICAL_EXPIRED}</p> : null}
      {status === 'error' ? (
        <p className={styles.error}>
          {action.errorKind === 'unavailable' ? CHAT_CLINICAL_UNAVAILABLE : CHAT_CLINICAL_ERROR}
        </p>
      ) : null}
      <div className={styles.actions}>
        {status === 'error' && onRetry && action.errorKind !== 'unavailable' ? (
          <Button variant="accent" size="sm" onClick={onRetry}>
            {CHAT_RETRY_LABEL}
          </Button>
        ) : null}
        {status === 'pending' || status === 'loading' ? (
          <Button
            variant="accent"
            size="sm"
            onClick={onConfirm}
            disabled={status === 'loading'}
          >
            <Check />
            {status === 'loading' ? 'Confirmando…' : confirmLabel}
          </Button>
        ) : null}
        {status === 'pending' || status === 'error' ? (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            {CHAT_CLINICAL_CANCEL}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
