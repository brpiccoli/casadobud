import { supabase } from '@/integrations/supabase/client';

export type ConfirmClinicalResult =
  | { ok: true }
  | { ok: false; reason: 'unavailable' | 'error' };

/**
 * Confirma ação clínica pendente.
 * Spec: RPC `casadobud.confirmar_acao(acao_pendente_id)` direto do front.
 * Sem a RPC (Modelo de dados): devolve unavailable — a UI não finge sucesso.
 */
export async function confirmClinicalAction(acaoId: string): Promise<ConfirmClinicalResult> {
  try {
    const client = supabase as unknown as {
      schema: (name: string) => {
        rpc: (
          fn: string,
          args: Record<string, string>,
        ) => Promise<{ error: { code?: string; message: string } | null }>;
      };
    };
    const { error } = await client.schema('casadobud').rpc('confirmar_acao', {
      acao_pendente_id: acaoId,
    });
    if (!error) return { ok: true };
    if (
      error.code === 'PGRST202' ||
      error.message.includes('Could not find the function') ||
      error.message.includes('schema cache')
    ) {
      return { ok: false, reason: 'unavailable' };
    }
    return { ok: false, reason: 'error' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
