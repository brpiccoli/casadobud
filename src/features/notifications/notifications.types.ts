export type NotifFrequencia = 'diaria' | 'semanal';

export type NotifDiaId = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom';

export type NotifModo = 'na_hora' | 'resumo';

export type NotifTipo =
  | 'vermelho'
  | 'ambar'
  | 'cinza'
  | 'azul'
  | 'janelas_smhat2'
  | 'prescricao'
  | 'adesao_pesquisa'
  | 'novidades';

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

export interface NotificationPrefsDraft {
  selected: NotifTipo[];
  modo: NotifModo;
  frequencia: NotifFrequencia;
  horario: string;
  dias: NotifDiaId[];
  semFimDeSemana: boolean;
  plan: EmergencyPlanDraft;
}
