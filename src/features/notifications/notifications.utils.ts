import type {
  EmergencyPlanDraft,
  NotifDiaId,
  NotifEmailPreview,
  NotifFrequencia,
  NotifModo,
  NotifTipo,
  NotificationPrefsDraft,
} from './notifications.types';
import {
  DEFAULT_EMERGENCY_PLAN,
  DEFAULT_NOTIFICATION_DIAS,
  DEFAULT_NOTIFICATION_HORARIO,
  NOTIFICATION_PREFS_STORAGE_KEY,
} from './notifications.constants';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_MIN_DIGITS = 10;

const DIA_TO_SMALLINT: Record<NotifDiaId, number> = {
  seg: 1,
  ter: 2,
  qua: 3,
  qui: 4,
  sex: 5,
  sab: 6,
  dom: 0,
};

export function isEmergencyPlanComplete(plan: EmergencyPlanDraft): boolean {
  if (!plan.secundarioNome.trim()) return false;
  if (!EMAIL_PATTERN.test(plan.secundarioEmail.trim())) return false;
  return plan.secundarioTelefone.replace(/\D/g, '').length >= PHONE_MIN_DIGITS;
}

/** Título do bloco · Figma 205:2 (“do Clube”) / card #21 (“da Instituição”). */
export function emergencyPlanTitle(trilha: 'clube' | 'instituicao', instituicaoLabel: string): string {
  const article = trilha === 'clube' ? 'do' : 'da';
  return `Plano de emergência ${article} ${instituicaoLabel}`;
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

  const counts =
    trilha === 'clube'
      ? '3 alertas âmbar · 1 alerta cinza'
      : '3 alertas âmbar · 4 pesquisas pendentes';

  return {
    subject: 'Seu resumo de quinta, 3 de dezembro',
    heading: 'Seu resumo de alertas',
    body: `Desde o último resumo: ${counts}. Abra a casadobud para ver quem precisa de você. Por segurança, o e-mail não traz nome nem escore.`,
    cta: 'Ver tudo na casadobud',
  };
}

export function defaultNotificationPrefs(selected: NotifTipo[]): NotificationPrefsDraft {
  return {
    selected,
    modo: 'na_hora',
    frequencia: 'diaria',
    horario: DEFAULT_NOTIFICATION_HORARIO,
    dias: DEFAULT_NOTIFICATION_DIAS,
    semFimDeSemana: true,
    plan: DEFAULT_EMERGENCY_PLAN,
  };
}

/** Shape alinhado a `membro_preferencia.notificacoes` / colunas do card. */
export function toMembroPreferenciaNotificacoes(prefs: NotificationPrefsDraft) {
  return {
    notif_tipos: prefs.selected,
    notif_modo: prefs.modo,
    notif_frequencia: prefs.frequencia,
    notif_dias: prefs.dias.map((dia) => DIA_TO_SMALLINT[dia]),
    notif_hora: prefs.horario,
    notif_sem_fim_de_semana: prefs.semFimDeSemana,
    plano_emergencia: prefs.plan,
  };
}

export function loadNotificationPrefs(fallbackSelected: NotifTipo[]): NotificationPrefsDraft {
  const fallback = defaultNotificationPrefs(fallbackSelected);
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefsDraft>;
    return {
      selected: Array.isArray(parsed.selected) ? (parsed.selected as NotifTipo[]) : fallback.selected,
      modo: parsed.modo === 'resumo' ? 'resumo' : 'na_hora',
      frequencia: (parsed.frequencia as NotifFrequencia) === 'semanal' ? 'semanal' : 'diaria',
      horario: typeof parsed.horario === 'string' ? parsed.horario : fallback.horario,
      dias: Array.isArray(parsed.dias) ? (parsed.dias as NotifDiaId[]) : fallback.dias,
      semFimDeSemana: parsed.semFimDeSemana !== false,
      plan: { ...fallback.plan, ...(parsed.plan ?? {}) },
    };
  } catch {
    return fallback;
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefsDraft): void {
  window.localStorage.setItem(
    NOTIFICATION_PREFS_STORAGE_KEY,
    JSON.stringify({
      ...prefs,
      membro_preferencia: toMembroPreferenciaNotificacoes(prefs),
    }),
  );
}
