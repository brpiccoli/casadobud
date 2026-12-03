import type { ReactNode } from 'react';

import type { ParticipanteSeed } from '@/features/alerts/alerts.types';
import type { CheckinAlvo, CheckinLembrete } from '@/features/checkins/checkins.types';

export type PrescribeCheckinTab = 'predefinido' | 'novo';

export interface PrescribeCheckinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Atleta da Visão do atleta. Entra pré-selecionado em "Para quem". */
  initialParticipanteId?: string;
}

export interface PrescribeCheckinFormProps {
  initialParticipanteId?: string;
  onClose: () => void;
}

export interface CheckinItemsEditorProps {
  itens: string[];
  onChange: (itens: string[]) => void;
}

export interface CheckinPreviewCardProps {
  labels: string[];
}

export interface CheckinRecipientsFieldProps {
  roster: ParticipanteSeed[];
  alvo: CheckinAlvo;
  initialParticipante: ParticipanteSeed | null;
  onChange: (alvo: CheckinAlvo) => void;
}

export interface CheckinStartFieldProps {
  now: Date;
  dateId: string;
  time: string;
  onChange: (value: { dateId: string; time: string }) => void;
}

export interface CheckinReminderFieldsProps {
  lembrete: CheckinLembrete;
  onChange: (lembrete: CheckinLembrete) => void;
}

export interface CheckinPillOption {
  id: string;
  label: string;
}

export interface CheckinPillSelectProps {
  ariaLabel: string;
  triggerLabel: string;
  options: CheckinPillOption[];
  onSelect: (id: string) => void;
  leading?: ReactNode;
}

export interface CheckinChoiceChipsProps<TValue extends string | number> {
  ariaLabel: string;
  value: TValue;
  options: ReadonlyArray<{ id: TValue; label: string }>;
  onChange: (value: TValue) => void;
}
