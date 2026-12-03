import { describe, expect, it } from 'vitest';

import { DEFAULT_EMERGENCY_PLAN, NOTIFICATION_TYPES } from './notifications.constants';
import {
  buildEmailPreview,
  emergencyPlanTitle,
  isEmergencyPlanComplete,
  toMembroPreferenciaNotificacoes,
} from './notifications.utils';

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

  it('título do plano usa artigo e capitalização do vocabulário', () => {
    expect(emergencyPlanTitle('clube', 'Clube')).toBe('Plano de emergência do Clube');
    expect(emergencyPlanTitle('instituicao', 'Instituição')).toBe(
      'Plano de emergência da Instituição',
    );
  });

  it('prévia do e-mail não traz nome nem escore e muda no Como', () => {
    const naHora = buildEmailPreview('na_hora', 'Juventus Mooca', 'clube');
    expect(naHora.subject).toBe('Novo alerta âmbar · Juventus Mooca');
    expect(naHora.body).toContain('não traz nome nem escore');
    expect(naHora.cta).toBe('Abrir na casadobud');

    const resumo = buildEmailPreview('resumo', 'Juventus Mooca', 'instituicao');
    expect(resumo.subject).toBe('Seu resumo de quinta, 3 de dezembro');
    expect(resumo.body).toContain('4 pesquisas pendentes');
    expect(resumo.body).toContain('não traz nome nem escore');
    expect(resumo.cta).toBe('Ver tudo na casadobud');
  });

  it('serializa preferências no shape de membro_preferencia', () => {
    const payload = toMembroPreferenciaNotificacoes({
      selected: ['vermelho', 'ambar'],
      modo: 'resumo',
      frequencia: 'diaria',
      horario: '08:00',
      dias: ['seg', 'ter', 'qua', 'qui', 'sex'],
      semFimDeSemana: true,
      plan: DEFAULT_EMERGENCY_PLAN,
    });
    expect(payload.notif_modo).toBe('resumo');
    expect(payload.notif_dias).toEqual([1, 2, 3, 4, 5]);
    expect(payload.notif_hora).toBe('08:00');
  });

  it('lista de avisos não menciona rastreio nem evento', () => {
    expect(JSON.stringify(NOTIFICATION_TYPES)).not.toMatch(/rastreio|evento|gatilho/i);
  });
});
