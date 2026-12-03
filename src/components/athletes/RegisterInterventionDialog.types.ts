import type { AlertaSeed } from '@/features/alerts/alerts.types';
import type { RegisterInterventionInput } from '@/features/athletes/athletes.types';

export type RegisterInterventionSubmit = Omit<RegisterInterventionInput, 'participanteId'>;

export interface RegisterInterventionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  athleteName: string;
  alertasAbertos: AlertaSeed[];
  /** Alerta de onde a pessoa veio (fila). Entra pré-selecionado para fechar. */
  preferredAlertaId?: string;
  isSaving: boolean;
  onSubmit: (input: RegisterInterventionSubmit) => void;
}

export interface RegisterInterventionFormProps extends Omit<
  RegisterInterventionDialogProps,
  'open' | 'onOpenChange'
> {
  onCancel: () => void;
}

export interface AxisSelectProps {
  label: string;
  value: string | undefined;
  options: Array<{ id: string; label: string }>;
  onChange: (id: string) => void;
}
