import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpcMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: rpcMock,
  },
}));

import { resolveInviteLink } from './invite.service';

describe('resolveInviteLink', () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it('usa o mock quando a RPC ainda não existe', async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: 'function casadobud_resolve_link_convite does not exist', code: 'PGRST202' },
    });

    const result = await resolveInviteLink('marina-aurora');
    expect(result.status).toBe('ativo');
    expect(result.psicologoNome).toBe('Marina Couto');
    expect(result.fromMock).toBe(true);
  });

  it('mapeia a resposta da RPC quando disponível', async () => {
    rpcMock.mockResolvedValue({
      data: {
        status: 'ativo',
        psicologo_nome: 'Pedro Clube',
        instituicao_nome: 'Juventus Mooca',
      },
      error: null,
    });

    const result = await resolveInviteLink('pedro-clube-sub17');
    expect(result).toEqual({
      slug: 'pedro-clube-sub17',
      status: 'ativo',
      psicologoNome: 'Pedro Clube',
      instituicaoNome: 'Juventus Mooca',
      fromMock: false,
    });
  });

  it('trata link indisponível do mock', async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: 'missing', code: 'PGRST202' },
    });

    const result = await resolveInviteLink('link-inativo');
    expect(result.status).toBe('indisponivel');
  });
});
