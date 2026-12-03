import {
  MOCK_CHECKIN_PRESCRITO,
  MOCK_SMHAT_JANELAS,
  cancelPendingPedidosOnRevoke,
} from './integration.mocks';

describe('cancelPendingPedidosOnRevoke', () => {
  it('cancela check-in e janela SMHAT2 sem tocar em rastreio', () => {
    const source = cancelPendingPedidosOnRevoke.toString();
    expect(source).not.toMatch(/rastreio/i);

    MOCK_CHECKIN_PRESCRITO[0]!.status = 'ativa';
    MOCK_SMHAT_JANELAS[1]!.status = 'aberta';

    cancelPendingPedidosOnRevoke('atl-01');

    expect(MOCK_CHECKIN_PRESCRITO[0]!.status).toBe('cancelada');
    expect(MOCK_SMHAT_JANELAS[1]!.status).toBe('cancelada');
  });
});
