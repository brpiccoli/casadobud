import { supabase } from '@/integrations/supabase/client';

type MembroAtualRpcResult = {
  data: Array<{ membro_id: string }> | null;
  error: { message: string } | null;
};

/**
 * Conta Auth sem `casadobud.membro` ativo não entra no shell (aceite #6).
 * Usa `fn_membro_atual` (SECURITY DEFINER) para não depender da RLS de `membro`.
 */
export async function hasActiveCasadobudMembro(userId: string): Promise<boolean> {
  if (!userId) return false;

  const { data, error } = (await (
    supabase as unknown as {
      schema: (name: string) => {
        rpc: (
          fn: string,
        ) => Promise<MembroAtualRpcResult>;
      };
    }
  )
    .schema('casadobud')
    .rpc('fn_membro_atual')) as MembroAtualRpcResult;

  if (error) {
    console.error('Falha ao verificar membro casadobud:', error.message);
    return false;
  }

  return (data?.length ?? 0) > 0 && Boolean(data?.[0]?.membro_id);
}
