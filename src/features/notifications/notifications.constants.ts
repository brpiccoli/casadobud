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
    label: 'Alerta vermelho',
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
    label: 'Alertas azuis (tendência do check-in)',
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
    label: 'Respostas de prescrição e rastreio',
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
