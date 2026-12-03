import type { EmergencyPlanDraft, NotifEmailPreview } from './notifications.types';
import type { NotifModo } from './notifications.constants';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_MIN_DIGITS = 10;

export function isEmergencyPlanComplete(plan: EmergencyPlanDraft): boolean {
  if (!plan.secundarioNome.trim()) return false;
  if (!EMAIL_PATTERN.test(plan.secundarioEmail.trim())) return false;
  return plan.secundarioTelefone.replace(/\D/g, '').length >= PHONE_MIN_DIGITS;
}

export function buildEmailPreview(
  modo: NotifModo,
  instituicaoNome: string,
  trilha: 'clube' | 'instituicao',
): NotifEmailPreview {
  const quem = trilha === 'clube' ? 'Um atleta do seu elenco' : 'Uma pessoa da sua instituição';

  if (modo === 'na_hora') {
    return {
      subject: `Novo alerta âmbar · ${instituicaoNome}`,
      heading: 'Chegou 1 alerta âmbar',
      body: `${quem} entrou na zona de atenção. Abra a casadobud para ver quem é e o que fazer. Por segurança, o e-mail não traz nome nem escore.`,
      cta: 'Abrir na casadobud',
    };
  }

  return {
    subject: `Seu resumo · ${instituicaoNome}`,
    heading: 'Seu resumo de alertas',
    body: 'Desde o último resumo: 3 alertas âmbar e 1 alerta cinza. Abra a casadobud para ver quem precisa de você. Por segurança, o e-mail não traz nome nem escore.',
    cta: 'Abrir na casadobud',
  };
}
