import { ITEM9_PROIBIDO, K_ANONIMATO } from './integration.constants';
import type { VSmhat2Resposta } from './integration.types';

/** Garante que nenhum payload de UI carregue valor numérico do item 9. */
export function assertNoItem9Value(payload: Record<string, unknown>): void {
  const banned = ['item9', 'item_9', 'phq9_item9', 'phq9Item9'];
  for (const key of banned) {
    if (key in payload) {
      throw new Error(`${ITEM9_PROIBIDO}: chave ${key} não pode existir no payload casadobud`);
    }
  }
}

/** Serialização segura para charts/tools — só flag booleana. */
export function smhatRespostaForUi(row: VSmhat2Resposta): Omit<VSmhat2Resposta, never> {
  assertNoItem9Value({
    janelaId: row.janelaId,
    escore: row.escore,
    flagItem9: row.flagItem9,
  });
  return row;
}

export function isGrupoElegivelAgregado(tamanhoGrupo: number): boolean {
  return tamanhoGrupo >= K_ANONIMATO;
}

export function formatVinculoRevogadoDate(revogadoEm: string): string {
  const date = new Date(revogadoEm);
  if (Number.isNaN(date.getTime())) return revogadoEm;
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatVinculoRevogadoChip(revogadoEm: string): string {
  return `Vínculo revogado em ${formatVinculoRevogadoDate(revogadoEm)}`;
}

export function formatVinculoRevogadoBanner(revogadoEm: string): string {
  return `Vínculo revogado em ${formatVinculoRevogadoDate(revogadoEm)}. Novos dados não chegam.`;
}

export function formatPessoasSairamNotice(count: number): string {
  if (count <= 0) return '';
  if (count === 1) return '1 pessoa saiu do grupo';
  return `${count} pessoas saíram do grupo`;
}

export function correlationId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
