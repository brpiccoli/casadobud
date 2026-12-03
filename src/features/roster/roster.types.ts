export type RosterSmhatState = 'pendente' | 'concluida' | 'vencida';

export interface RosterSmhatWindow {
  nome: string;
  estado: RosterSmhatState;
}

export interface RosterCheckin {
  cadencia: string;
  feitos: number;
  total: number;
}

export interface RosterAthlete {
  id: string;
  nome: string;
  iniciais: string;
  categoria: string;
  desde: string;
  ultimoUso: string | null;
  janela: RosterSmhatWindow | null;
  checkin: RosterCheckin | null;
}

export interface RosterSnapshot {
  athletes: RosterAthlete[];
  categorias: string[];
}

export type RosterFilterId =
  'todas' | 'sem_uso' | 'checkin_ativo' | 'pesquisa_pendente' | `categoria:${string}`;

export interface RosterFilterChip {
  id: RosterFilterId;
  label: string;
  count: number;
}

export type SmhatRecipientScope =
  { tipo: 'todos' } | { tipo: 'categoria'; categoria: string } | { tipo: 'selecionados' };

export type SmhatReminderMode = 'diario' | 'nenhum';

export interface SmhatReminder {
  modo: SmhatReminderMode;
  maximo: number;
}

export interface SendSmhatInput {
  athleteIds: string[];
  janelaNome: string;
  prazoDias: number;
  lembrete: SmhatReminder;
}

export interface SendSmhatResult {
  loteId: string;
  enviados: number;
}

export interface RosterCategoryChange {
  athleteIds: string[];
  categoria: string;
  nova?: boolean;
}

export interface RosterCopy {
  description: string;
  allFilter: string;
  searchPlaceholder: string;
  person: string;
  group: string;
  since: string;
  view: string;
  remove: string;
  createGroup: string;
  defineGroup: string;
  emptyTitle: string;
  emptyDescription: string;
  footnote: string;
  institutionLabel: string;
}
