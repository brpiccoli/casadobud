import type { InviteLinkResolution } from './invite.types';

/** Seeds alinhados ao seed_casadobud_*.sql — usados quando a RPC pública ainda não existe. */
const MOCK_BY_SLUG: Record<string, Omit<InviteLinkResolution, 'slug' | 'fromMock'>> = {
  'pedro-clube-sub17': {
    status: 'ativo',
    psicologoNome: 'Pedro Clube',
    instituicaoNome: 'Juventus Mooca',
  },
  'pedro-clube-sub20': {
    status: 'ativo',
    psicologoNome: 'Pedro Clube',
    instituicaoNome: 'Juventus Mooca',
  },
  'sofia-escola-turma-a': {
    status: 'ativo',
    psicologoNome: 'Sofia Escola',
    instituicaoNome: 'Escola Sem Vínculo',
  },
  'marina-aurora': {
    status: 'ativo',
    psicologoNome: 'Marina Couto',
    instituicaoNome: 'Aurora Logística',
  },
  'link-inativo': {
    status: 'indisponivel',
    psicologoNome: null,
    instituicaoNome: null,
  },
};

export function resolveInviteMock(slug: string): InviteLinkResolution {
  const normalized = slug.trim().toLowerCase();
  const hit = MOCK_BY_SLUG[normalized];
  if (!hit) {
    return {
      slug: normalized,
      status: 'nao_encontrado',
      psicologoNome: null,
      instituicaoNome: null,
      fromMock: true,
    };
  }
  return { slug: normalized, ...hit, fromMock: true };
}
