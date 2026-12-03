export type NotifFrequencia = 'diaria' | 'semanal';

export type NotifDiaId = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom';

export interface NotifDiaOption {
  id: NotifDiaId;
  initial: string;
  label: string;
}

export interface EmergencyPlanDraft {
  escalarAposMin: number;
  secundarioNome: string;
  secundarioPapel: string;
  secundarioTelefone: string;
  secundarioEmail: string;
  orientacao: string;
}

export interface NotifEmailPreview {
  subject: string;
  heading: string;
  body: string;
  cta: string;
}
