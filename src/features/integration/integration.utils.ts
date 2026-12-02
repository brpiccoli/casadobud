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

export function formatVinculoRevogadoBanner(revogadoEm: string): string {
  const date = new Date(revogadoEm);
  const label = Number.isNaN(date.getTime())
    ? revogadoEm
    : date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  return `Vínculo revogado em ${label}. Novos dados não chegam.`;
}

export function correlationId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
