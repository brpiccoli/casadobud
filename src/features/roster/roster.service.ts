import { cancelActiveCheckinsForParticipante } from '@/features/checkins/checkins.service';
import {
  appendSmhatJanelas,
  cancelPendingPedidosOnRevoke,
  enqueueOutboundPedido,
  ingestVinculoRevogado,
  markVinculoRevogado,
  recordAuditoriaAcesso,
  type SmhatJanelaContract,
  type VinculoRevogadoContract,
} from '@/features/integration';

import { buildRosterSeed } from './roster.mocks';
import type {
  RosterAthlete,
  RosterCategoryChange,
  RosterSnapshot,
  SendSmhatInput,
  SendSmhatResult,
} from './roster.types';
import { findCategory, mergeCategories, normalizeCategoryName, smhatDeadline } from './roster.utils';

const MS_PER_DAY = 86_400_000;
const COLETA_RETENTION_DAYS = 30;
const DEFAULT_INSTITUICAO_ID = 'inst-clube-demo';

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

/** Sai do elenco só na tela; preferir `revogarVinculo` para o fluxo completo. */
export async function removeFromRoster(athleteIds: string[]): Promise<RosterAthlete[]> {
  const current = ensureStore();
  const target = new Set(athleteIds);
  const removed = current.athletes.filter((athlete) => target.has(athlete.id));
  current.athletes = current.athletes.filter((athlete) => !target.has(athlete.id));
  return removed;
}

/**
 * Mock de `revogar_vinculo(participante_id)`: motivo_fim=casadobud, outbox vinculo.revogado,
 * cancela check-in e janela SMHAT2 pendentes (sem rastreio), remove do elenco.
 */
export async function revogarVinculo(participanteId: string): Promise<RosterAthlete> {
  const current = ensureStore();
  const athlete = current.athletes.find((row) => row.id === participanteId);
  if (!athlete) {
    throw new Error('Não deu para remover agora. Tente de novo.');
  }

  const revogadoEm = new Date();
  const contract: VinculoRevogadoContract = {
    participanteId,
    instituicaoId: DEFAULT_INSTITUICAO_ID,
    motivoFim: 'casadobud',
    revogadoEm: revogadoEm.toISOString(),
    apagarColetaEm: new Date(
      revogadoEm.getTime() + COLETA_RETENTION_DAYS * MS_PER_DAY,
    ).toISOString(),
    premiumInstitucionalEncerrado: true,
  };

  markVinculoRevogado(contract);
  ingestVinculoRevogado(contract);
  recordAuditoriaAcesso('vinculo.revogado', 'participante', participanteId, {
    motivo_fim: 'casadobud',
    instituicao_id: DEFAULT_INSTITUICAO_ID,
    apagar_coleta_em: contract.apagarColetaEm,
  });
  cancelPendingPedidosOnRevoke(participanteId);
  cancelActiveCheckinsForParticipante(participanteId);
  current.athletes = current.athletes.filter((row) => row.id !== participanteId);
  return athlete;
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
 * Mock até a RPC `enviar_smhat2(destinatarios, nome, prazo, lembrete)` → outbox `smhat.enviada`.
 */
export async function sendSmhatSurvey(input: SendSmhatInput): Promise<SendSmhatResult> {
  const current = ensureStore();
  const target = new Set(input.athleteIds);
  const loteId = crypto.randomUUID();
  const abreEm = new Date();
  const fechaEm = smhatDeadline(abreEm, input.prazoDias);

  const janelas: SmhatJanelaContract[] = input.athleteIds.map((participanteId) => ({
    id: crypto.randomUUID(),
    loteId,
    participanteId,
    nome: input.janelaNome,
    abreEm: abreEm.toISOString(),
    fechaEm: fechaEm.toISOString(),
    lembrete: { modo: input.lembrete.modo, maximo: input.lembrete.maximo },
    status: 'aberta',
  }));

  appendSmhatJanelas(janelas);
  current.athletes = current.athletes.map((athlete) =>
    target.has(athlete.id)
      ? { ...athlete, janela: { nome: input.janelaNome, estado: 'pendente' } }
      : athlete,
  );

  enqueueOutboundPedido('smhat.enviada', {
    lote_id: loteId,
    nome: input.janelaNome,
    prazo_dias: input.prazoDias,
    lembrete: input.lembrete,
    janelas: janelas.map((janela) => ({
      janela_id: janela.id,
      participante_id: janela.participanteId,
      abre_em: janela.abreEm,
      fecha_em: janela.fechaEm,
    })),
  });

  recordAuditoriaAcesso('smhat.enviada', 'lote', loteId, {
    destinatarios: input.athleteIds.length,
    nome: input.janelaNome,
    prazo_dias: input.prazoDias,
  });

  return { loteId, enviados: input.athleteIds.length };
}
