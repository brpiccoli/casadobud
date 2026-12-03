import type { Trilha } from '@/features/vocabulary/vocabulary.types';

import type { RosterCopy, SmhatReminderMode } from './roster.types';

export const SUGGESTED_CATEGORIES = ['Sub-15', 'Sub-17', 'Sub-20', 'Profissional'] as const;

export const MAX_CATEGORY_LENGTH = 24;
export const INACTIVITY_DAYS = 7;
export const CHECKIN_CADENCE_LABEL = 'Diário';

export const SMHAT_WINDOW_OPTIONS = [
  { id: 'pre', label: 'Pré-temporada' },
  { id: 'meio', label: 'Meio' },
  { id: 'fim', label: 'Fim' },
  { id: 'outra', label: 'Outra…' },
] as const;

export type SmhatWindowOptionId = (typeof SMHAT_WINDOW_OPTIONS)[number]['id'];

export const DEFAULT_SMHAT_WINDOW: SmhatWindowOptionId = 'meio';
export const MAX_SMHAT_WINDOW_NAME_LENGTH = 40;

export const SMHAT_DEADLINE_OPTIONS_DAYS = [3, 5, 7, 10, 14] as const;
export const DEFAULT_SMHAT_DEADLINE_DAYS = 7;

export const SMHAT_REMINDER_MODE_OPTIONS: ReadonlyArray<{ id: SmhatReminderMode; label: string }> =
  [
    { id: 'diario', label: '1 por dia até responder' },
    { id: 'nenhum', label: 'Sem lembretes' },
  ];

export const SMHAT_REMINDER_MAX_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;
export const DEFAULT_SMHAT_REMINDER_MAX = 7;

export const SMHAT_STATE_LABEL = {
  pendente: 'pendente',
  concluida: 'concluída',
  vencida: 'vencida',
} as const;

export const ROSTER_COPY: Record<Trilha, RosterCopy> = {
  clube: {
    description:
      'Atletas que entraram pelo seu link de convite. Categoria, datas e pendências; nunca o conteúdo das conversas.',
    allFilter: 'Todas as categorias',
    searchPlaceholder: 'Buscar atleta',
    person: 'Atleta',
    group: 'Categoria',
    since: 'Desde',
    view: 'Ver atleta',
    remove: 'Remover do elenco',
    createGroup: 'Nova categoria',
    defineGroup: 'Definir categoria',
    emptyTitle: 'Nenhum atleta por aqui ainda',
    emptyDescription: 'Quem entrar pelo seu link de convite aparece aqui.',
    footnote:
      'Quem sai do vínculo some do elenco na hora; intervenções e alertas ficam no histórico do atleta.',
    institutionLabel: 'clube',
  },
  instituicao: {
    description:
      'Quem entrou pelo seu link de convite. Nome de exibição, grupo e datas; nunca o conteúdo das conversas.',
    allFilter: 'Todos os grupos',
    searchPlaceholder: 'Buscar por nome',
    person: 'Participante',
    group: 'Grupo',
    since: 'No grupo desde',
    view: 'Ver participante',
    remove: 'Remover da lista',
    createGroup: 'Novo grupo',
    defineGroup: 'Definir grupo',
    emptyTitle: 'Nenhum participante por aqui ainda',
    emptyDescription: 'Quem entrar pelo seu link de convite aparece aqui.',
    footnote:
      'Quem sai do vínculo some da lista na hora; alertas antigos ficam no histórico da pessoa.',
    institutionLabel: 'instituição',
  },
};
