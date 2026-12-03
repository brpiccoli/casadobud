import { buildRosterSeed } from './roster.mocks';
import type {
  RosterAthlete,
  RosterCategoryChange,
  RosterSnapshot,
  SendSmhatInput,
  SendSmhatResult,
} from './roster.types';
import { findCategory, mergeCategories, normalizeCategoryName } from './roster.utils';

interface RosterStore {
  athletes: RosterAthlete[];
  customCategories: string[];
}

let store: RosterStore | null = null;

function ensureStore(): RosterStore {
  if (store) return store;
  store = { athletes: buildRosterSeed(new Date()), customCategories: [] };
  return store;
}

function snapshot(current: RosterStore): RosterSnapshot {
  return {
    athletes: current.athletes,
    categorias: mergeCategories(current.athletes, current.customCategories),
  };
}

export function resetRosterStore(): void {
  store = null;
}

/**
 * Atletas dos grupos do psicólogo. Mock em memória até as RPCs do elenco;
 * o filtro por grupo do membro passa a ser feito no banco (RLS).
 */
export async function fetchRoster(): Promise<RosterSnapshot> {
  return snapshot(ensureStore());
}

export async function createRosterCategory(rawName: string): Promise<string> {
  const current = ensureStore();
  const name = normalizeCategoryName(rawName);
  if (!name) throw new Error('Dê um nome para a categoria');
  const existing = findCategory(mergeCategories(current.athletes, current.customCategories), name);
  if (existing) return existing;
  current.customCategories = [...current.customCategories, name];
  return name;
}

export async function updateRosterCategory({
  athleteIds,
  categoria,
}: Omit<RosterCategoryChange, 'nova'>): Promise<void> {
  const current = ensureStore();
  const target = new Set(athleteIds);
  current.athletes = current.athletes.map((athlete) =>
    target.has(athlete.id) ? { ...athlete, categoria } : athlete,
  );
}

/** Sai do elenco só na tela até o fluxo de desvínculo existir; devolve o que saiu para desfazer. */
export async function removeFromRoster(athleteIds: string[]): Promise<RosterAthlete[]> {
  const current = ensureStore();
  const target = new Set(athleteIds);
  const removed = current.athletes.filter((athlete) => target.has(athlete.id));
  current.athletes = current.athletes.filter((athlete) => !target.has(athlete.id));
  return removed;
}

export async function restoreToRoster(athletes: RosterAthlete[]): Promise<void> {
  const current = ensureStore();
  const present = new Set(current.athletes.map((athlete) => athlete.id));
  current.athletes = [
    ...current.athletes,
    ...athletes.filter((athlete) => !present.has(athlete.id)),
  ];
}

/**
 * Envio coletivo da pesquisa SMHAT2: uma janela por atleta, todas no mesmo lote.
 * Mock até a RPC `enviar_smhat2(destinatarios, nome, prazo, lembrete)`.
 */
export async function sendSmhatSurvey(input: SendSmhatInput): Promise<SendSmhatResult> {
  const current = ensureStore();
  const target = new Set(input.athleteIds);
  current.athletes = current.athletes.map((athlete) =>
    target.has(athlete.id)
      ? { ...athlete, janela: { nome: input.janelaNome, estado: 'pendente' } }
      : athlete,
  );
  return { loteId: crypto.randomUUID(), enviados: input.athleteIds.length };
}
