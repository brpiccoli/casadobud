import { supabase } from '@/integrations/supabase/client';

type MembroLookupResult = {
  data: Array<{ id: string }> | null;
  error: { message: string } | null;
};

/**
 * Conta Auth sem `casadobud.membro` ativo não entra no shell (aceite #6).
 * Sem membro, a RLS devolve lista vazia.
 */
export async function hasActiveCasadobudMembro(userId: string): Promise<boolean> {
  if (!userId) return false;

  const { data, error } = (await (
    supabase as unknown as {
      schema: (name: string) => {
        from: (table: string) => {
          select: (columns: string) => {
            eq: (column: string, value: string | boolean) => {
              eq: (column: string, value: string | boolean) => {
                limit: (count: number) => Promise<MembroLookupResult>;
              };
            };
          };
        };
      };
    }
  )
    .schema('casadobud')
    .from('membro')
    .select('id')
    .eq('user_id', userId)
    .eq('ativo', true)
    .limit(1)) as MembroLookupResult;

  if (error) {
    console.error('Falha ao verificar membro casadobud:', error.message);
    return false;
  }

  return (data?.length ?? 0) > 0;
}
