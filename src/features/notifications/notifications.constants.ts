import type { EmergencyPlanDraft, NotifDiaOption, NotifFrequencia } from './notifications.types';

export type NotifTipo =
  | 'vermelho'
  | 'ambar'
  | 'cinza'
  | 'azul'
  | 'janelas_smhat2'
  | 'prescricao'
  | 'adesao_pesquisa'
  | 'novidades';

export type NotifModo = 'na_hora' | 'resumo';

export interface NotifTypeOption {
  id: NotifTipo;
  label: string;
  locked?: boolean;
  defaultOn?: boolean;
  trilhas: Array<'clube' | 'instituicao' | 'comum'>;
  papeis: Array<'psicologo' | 'gestao' | 'admin_instituicao'>;
}

export const NOTIFICATION_TYPES: NotifTypeOption[] = [
  {
    id: 'vermelho',
    label: 'Alerta vermelho · sempre',
    locked: true,
    defaultOn: true,
    trilhas: ['comum'],
    papeis: ['psicologo'],
  },
  {
    id: 'ambar',
    label: 'Alertas âmbar',
    defaultOn: true,
    trilhas: ['comum'],
    papeis: ['psicologo'],
  },
  {
    id: 'cinza',
    label: 'Alertas cinza',
    defaultOn: true,
    trilhas: ['comum'],
    papeis: ['psicologo'],
  },
  {
    id: 'azul',
    label: 'Alertas azuis',
    defaultOn: false,
    trilhas: ['clube'],
    papeis: ['psicologo'],
  },
  {
    id: 'janelas_smhat2',
    label: 'Janelas SMHAT2',
    defaultOn: false,
    trilhas: ['clube'],
    papeis: ['psicologo'],
  },
  {
    id: 'prescricao',
    label: 'Respostas de check-in',
    defaultOn: false,
    trilhas: ['clube'],
    papeis: ['psicologo'],
  },
  {
    id: 'adesao_pesquisa',
    label: 'Adesão à Pesquisa de saúde',
    defaultOn: true,
    trilhas: ['instituicao'],
    papeis: ['psicologo'],
  },
  {
    id: 'novidades',
    label: 'Novidades da casadobud',
    defaultOn: true,
    trilhas: ['comum'],
    papeis: ['psicologo', 'gestao', 'admin_instituicao'],
  },
];

export const NOTIFICATION_MODOS: { id: NotifModo; label: string }[] = [
  { id: 'na_hora', label: 'Cada aviso na hora' },
  { id: 'resumo', label: 'Tudo junto num resumo' },
];

export function notificationTypesForContext(input: {
  trilha: 'clube' | 'instituicao';
  papel: 'psicologo' | 'gestao' | 'admin_instituicao';
}): NotifTypeOption[] {
  return NOTIFICATION_TYPES.filter((item) => {
    if (!item.papeis.includes(input.papel)) return false;
    return item.trilhas.includes('comum') || item.trilhas.includes(input.trilha);
  });
}

export const NOTIFICATION_FREQUENCIAS: { id: NotifFrequencia; label: string }[] = [
  { id: 'diaria', label: 'Diário' },
  { id: 'semanal', label: 'Semanal' },
];

export const NOTIFICATION_DIAS: NotifDiaOption[] = [
  { id: 'seg', initial: 'S', label: 'Segunda' },
  { id: 'ter', initial: 'T', label: 'Terça' },
  { id: 'qua', initial: 'Q', label: 'Quarta' },
  { id: 'qui', initial: 'Q', label: 'Quinta' },
  { id: 'sex', initial: 'S', label: 'Sexta' },
  { id: 'sab', initial: 'S', label: 'Sábado' },
  { id: 'dom', initial: 'D', label: 'Domingo' },
];

export const NOTIFICATION_HORARIOS: string[] = Array.from(
  { length: 15 },
  (_, index) => `${String(index + 6).padStart(2, '0')}:00`,
);

export const DEFAULT_NOTIFICATION_HORARIO = '08:00';

export const DEFAULT_NOTIFICATION_DIAS = NOTIFICATION_DIAS.slice(0, 5).map((dia) => dia.id);

export const EMERGENCY_ESCALATION_OPTIONS_MIN = [15, 30, 45, 60, 90, 120] as const;

export const DEFAULT_EMERGENCY_PLAN: EmergencyPlanDraft = {
  escalarAposMin: 60,
  secundarioNome: '',
  secundarioPapel: '',
  secundarioTelefone: '',
  secundarioEmail: '',
  orientacao: '',
};

export const NOTIFICATION_PREFS_STORAGE_KEY = 'casadobud:notif-prefs';
