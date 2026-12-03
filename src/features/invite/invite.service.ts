import { supabase } from '@/integrations/supabase/client';

import { resolveInviteMock } from './invite.mocks';
import type { InviteLinkResolution, InviteLinkStatus } from './invite.types';
import { normalizeInviteSlug } from './invite.utils';

type RpcRow = {
  status?: string | null;
  psicologo_nome?: string | null;
  instituicao_nome?: string | null;
};

function mapStatus(raw: string | null | undefined): InviteLinkStatus {
  if (raw === 'ativo') return 'ativo';
  if (raw === 'indisponivel') return 'indisponivel';
  return 'nao_encontrado';
}

/**
 * Resolve GET /c/{slug}. Tenta RPC pública `casadobud_resolve_link_convite`;
 * se a função ainda não existir no projeto, cai no mock local.
 */
export async function resolveInviteLink(rawSlug: string): Promise<InviteLinkResolution> {
  const slug = normalizeInviteSlug(rawSlug);
  if (!slug) {
    return {
      slug: '',
      status: 'nao_encontrado',
      psicologoNome: null,
      instituicaoNome: null,
      fromMock: true,
    };
  }

  try {
    // RPC pública ainda não está no Database tipado; cast local até a migration chegar.
    const { data, error } = await (
      supabase as unknown as {
        rpc: (
          fn: 'casadobud_resolve_link_convite',
          args: { p_slug: string },
        ) => Promise<{ data: RpcRow | RpcRow[] | null; error: { message: string } | null }>;
      }
    ).rpc('casadobud_resolve_link_convite', { p_slug: slug });

    if (error) {
      return resolveInviteMock(slug);
    }

    const row = (Array.isArray(data) ? data[0] : data) ?? null;
    if (!row) {
      return {
        slug,
        status: 'nao_encontrado',
        psicologoNome: null,
        instituicaoNome: null,
        fromMock: false,
      };
    }

    return {
      slug,
      status: mapStatus(row.status),
      psicologoNome: row.psicologo_nome?.trim() || null,
      instituicaoNome: row.instituicao_nome?.trim() || null,
      fromMock: false,
    };
  } catch {
    return resolveInviteMock(slug);
  }
}
