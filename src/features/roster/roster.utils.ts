import { addDays, differenceInCalendarDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import type {
  TranslateOptions,
  Trilha,
  VocabularyKey,
} from '@/features/vocabulary/vocabulary.types';

import {
  INACTIVITY_DAYS,
  MAX_CATEGORY_LENGTH,
  SMHAT_STATE_LABEL,
  SUGGESTED_CATEGORIES,
} from './roster.constants';
import type {
  RosterAthlete,
  RosterCheckin,
  RosterFilterChip,
  RosterFilterId,
  RosterSmhatWindow,
  SmhatRecipientScope,
} from './roster.types';

type Translate = (key: VocabularyKey, options?: TranslateOptions) => string;

const CATEGORY_FILTER_PREFIX = 'categoria:';
const EMPTY_CELL = '—';

function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function categoryFilterId(categoria: string): RosterFilterId {
  return `${CATEGORY_FILTER_PREFIX}${categoria}`;
}

export function categoryFromFilterId(filter: RosterFilterId): string | null {
  if (!filter.startsWith(CATEGORY_FILTER_PREFIX)) return null;
  return filter.slice(CATEGORY_FILTER_PREFIX.length);
}

export function normalizeCategoryName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_CATEGORY_LENGTH);
}

export function findCategory(categories: readonly string[], name: string): string | null {
  const target = normalizeText(name);
  return categories.find((category) => normalizeText(category) === target) ?? null;
}

export function mergeCategories(
  athletes: readonly RosterAthlete[],
  custom: readonly string[],
): string[] {
  const merged: string[] = [...SUGGESTED_CATEGORIES];
  const extras = [...athletes.map((athlete) => athlete.categoria), ...custom];
  extras.forEach((category) => {
    if (!category || findCategory(merged, category)) return;
    merged.push(category);
  });
  const suggestedCount = SUGGESTED_CATEGORIES.length;
  const rest = merged.slice(suggestedCount).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return [...merged.slice(0, suggestedCount), ...rest];
}

export function formatSince(iso: string): string {
  return format(new Date(iso), 'MMM yyyy', { locale: ptBR });
}

export function formatLastUse(iso: string | null, now: Date): string {
  if (!iso) return 'nunca';
  const days = differenceInCalendarDays(now, new Date(iso));
  if (days <= 0) return 'hoje';
  if (days === 1) return 'ontem';
  return `há ${days} dias`;
}

export function formatSmhatWindow(janela: RosterSmhatWindow | null): {
  label: string;
  state: RosterSmhatWindow['estado'] | null;
} {
  if (!janela) return { label: 'nunca enviada', state: null };
  return { label: `${janela.nome} · ${SMHAT_STATE_LABEL[janela.estado]}`, state: janela.estado };
}

export function formatCheckin(checkin: RosterCheckin | null): string {
  if (!checkin) return EMPTY_CELL;
  if (checkin.feitos >= checkin.total) return `${checkin.cadencia} · ativo`;
  return `${checkin.cadencia} · ${checkin.feitos} de ${checkin.total}`;
}

export function isInactive(athlete: RosterAthlete, now: Date): boolean {
  if (!athlete.ultimoUso) return true;
  return differenceInCalendarDays(now, new Date(athlete.ultimoUso)) >= INACTIVITY_DAYS;
}

export function hasPendingSurvey(athlete: RosterAthlete): boolean {
  return athlete.janela !== null && athlete.janela.estado !== 'concluida';
}

function matchesFilter(athlete: RosterAthlete, filter: RosterFilterId, now: Date): boolean {
  if (filter === 'todas') return true;
  if (filter === 'sem_uso') return isInactive(athlete, now);
  if (filter === 'checkin_ativo') return athlete.checkin !== null;
  if (filter === 'pesquisa_pendente') return hasPendingSurvey(athlete);
  return athlete.categoria === categoryFromFilterId(filter);
}

export function sortRosterByName(athletes: readonly RosterAthlete[]): RosterAthlete[] {
  return [...athletes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function filterRoster(
  athletes: readonly RosterAthlete[],
  filter: RosterFilterId,
  query: string,
  now: Date,
): RosterAthlete[] {
  const term = normalizeText(query);
  const filtered = athletes.filter(
    (athlete) =>
      matchesFilter(athlete, filter, now) && (!term || normalizeText(athlete.nome).includes(term)),
  );
  return sortRosterByName(filtered);
}

export function buildFilterChips(
  athletes: readonly RosterAthlete[],
  now: Date,
  options: { todasLabel: string; includeClubChips: boolean },
): RosterFilterChip[] {
  const categories = [...new Set(athletes.map((athlete) => athlete.categoria))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  );
  const chips: RosterFilterChip[] = [
    { id: 'todas', label: options.todasLabel, count: athletes.length },
    ...categories.map((categoria) => ({
      id: categoryFilterId(categoria),
      label: categoria,
      count: athletes.filter((athlete) => athlete.categoria === categoria).length,
    })),
    {
      id: 'sem_uso',
      label: `Sem uso há ${INACTIVITY_DAYS} dias`,
      count: athletes.filter((athlete) => isInactive(athlete, now)).length,
    },
  ];
  if (!options.includeClubChips) return chips;
  return [
    ...chips,
    {
      id: 'checkin_ativo',
      label: 'Check-in ativo',
      count: athletes.filter((athlete) => athlete.checkin !== null).length,
    },
    {
      id: 'pesquisa_pendente',
      label: 'Pesquisa pendente',
      count: athletes.filter(hasPendingSurvey).length,
    },
  ];
}

export function resolveSmhatRecipients(
  scope: SmhatRecipientScope,
  athletes: readonly RosterAthlete[],
  selectedIds: readonly string[],
): string[] {
  if (scope.tipo === 'todos') return athletes.map((athlete) => athlete.id);
  if (scope.tipo === 'categoria') {
    return athletes
      .filter((athlete) => athlete.categoria === scope.categoria)
      .map((athlete) => athlete.id);
  }
  const selected = new Set(selectedIds);
  return athletes.filter((athlete) => selected.has(athlete.id)).map((athlete) => athlete.id);
}

export function smhatDeadline(now: Date, days: number): Date {
  return addDays(now, days);
}

export function formatDeadlineDate(date: Date): string {
  return format(date, 'dd/MM');
}

export function formatDeadlineOption(now: Date, days: number): string {
  return `${formatDeadlineDate(smhatDeadline(now, days))} · ${days} dias`;
}

export function formatSendSmhatCta(count: number): string {
  return count === 1 ? 'Enviar para 1 atleta' : `Enviar para ${count} atletas`;
}

export function formatSelectedCount(count: number): string {
  return count === 1 ? '1 selecionado' : `${count} selecionados`;
}

export function rosterTitle(trilha: Trilha, t: Translate): string {
  if (trilha === 'clube') return t('conjunto', { maiuscula: true });
  return t('participante', { plural: true, maiuscula: true });
}

export function buildRemoveAthleteCopy(
  nome: string,
  options: { listNoun: 'elenco' | 'lista'; institutionLabel: string },
): { title: string; body: string; cancel: string; confirm: string } {
  const title =
    options.listNoun === 'elenco'
      ? `Remover ${nome} do elenco?`
      : `Remover ${nome} da lista?`;
  const premiumOf =
    options.institutionLabel === 'clube' ? 'do clube' : `da ${options.institutionLabel}`;
  return {
    title,
    body: `Ele continua com o app Bud, sem o Premium ${premiumOf}. Os dados de coleta somem da casadobud em 30 dias; intervenções e alertas ficam no histórico com a marca “vínculo encerrado”. Para voltar, ele precisa entrar pelo seu link de novo.`,
    cancel: 'Cancelar',
    confirm: 'Remover',
  };
}
