import type { EmergencyPlanDraft } from '@/features/notifications/notifications.types';

export interface EmergencyPlanCardProps {
  instituicaoLabel: string;
  trilha: 'clube' | 'instituicao';
  primaryName: string;
  plan: EmergencyPlanDraft;
  onChange: (next: EmergencyPlanDraft) => void;
}

export interface PlanFieldProps {
  id: string;
  label: string;
  value: string;
  type?: 'text' | 'tel' | 'email';
  onChange: (value: string) => void;
}
