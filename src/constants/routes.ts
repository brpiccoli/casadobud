export const ROUTES = {
  /** Canonical login path (aliases: /entrar). */
  login: '/entrar',
  forgotPassword: '/recuperar',
  forgotPasswordSent: '/recuperar/enviado',
  resetPassword: '/redefinir',
  firstAccess: '/primeiro-acesso',
  chat: '/chat',
  charts: '/graficos',
  chartBuilder: '/graficos/novo',
  athlete: '/atletas',
  participant: '/participantes',
  roster: '/elenco',
  prescribeCheckin: '/prescrever-checkin',
  rastreioOpcional: '/rastreio-opcional',
  alertsCare: '/alertas',
  integration: '/integracao',
  voice: '/voz',
  profile: '/perfil',
  profileNotifications: '/perfil/notificacoes',
  foundations: '/fundacoes',
} as const;

export const DEFAULT_AUTHENTICATED_ROUTE = ROUTES.chat;

export function conversationPath(conversationId: string): string {
  return `${ROUTES.chat}/${conversationId}`;
}

export function chartBuilderPath(graphId: string): string {
  return `${ROUTES.chartBuilder}/${graphId}`;
}

export function athletePath(participanteId: string): string {
  return `${ROUTES.athlete}/${participanteId}`;
}

export function rosterPath(trilha: 'clube' | 'instituicao'): string {
  return trilha === 'clube' ? ROUTES.roster : ROUTES.participant;
}

export function participantPath(participanteId: string): string {
  return `${ROUTES.participant}/${participanteId}`;
}

export function voicePath(conversationId: string): string {
  return `${ROUTES.voice}/${conversationId}`;
}
