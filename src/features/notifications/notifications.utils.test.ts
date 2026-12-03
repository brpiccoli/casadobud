import { describe, expect, it } from 'vitest';

import { DEFAULT_EMERGENCY_PLAN, NOTIFICATION_TYPES } from './notifications.constants';
import { buildEmailPreview, isEmergencyPlanComplete } from './notifications.utils';

describe('notifications.utils', () => {
  it('plano só está completo com nome, telefone e e-mail do secundário', () => {
    expect(isEmergencyPlanComplete(DEFAULT_EMERGENCY_PLAN)).toBe(false);
    expect(
      isEmergencyPlanComplete({
        ...DEFAULT_EMERGENCY_PLAN,
        secundarioNome: 'Dra. Lúcia Prado',
        secundarioTelefone: '(11) 98877-2210',
        secundarioEmail: 'lucia.prado@juventusmooca.com.br',
      }),
    ).toBe(true);
    expect(
      isEmergencyPlanComplete({
        ...DEFAULT_EMERGENCY_PLAN,
        secundarioNome: 'Dra. Lúcia Prado',
        secundarioTelefone: '1198',
        secundarioEmail: 'lucia.prado@juventusmooca.com.br',
      }),
    ).toBe(false);
  });

  it('prévia do e-mail não traz nome nem escore e usa texto humano', () => {
    const preview = buildEmailPreview('na_hora', 'Juventus Mooca', 'clube');
    expect(preview.subject).toBe('Novo alerta âmbar · Juventus Mooca');
    expect(preview.body).toContain('não traz nome nem escore');
    expect(buildEmailPreview('resumo', 'Juventus Mooca', 'instituicao').body).toContain(
      'não traz nome nem escore',
    );
  });

  it('lista de avisos não menciona rastreio nem evento', () => {
    expect(JSON.stringify(NOTIFICATION_TYPES)).not.toMatch(/rastreio|evento|gatilho/i);
  });
});
