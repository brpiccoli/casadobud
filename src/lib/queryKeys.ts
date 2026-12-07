export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  staffConversations: (userId: string) => ['staffConversations', userId] as const,
  roster: (userId: string) => ['roster', userId] as const,
  alertasAbertos: ['alertasAbertos'] as const,
  athleteClinical: (participanteId: string) => ['athleteClinical', participanteId] as const,
  athleteResumos: (participanteId: string) => ['athleteResumos', participanteId] as const,
  checkinRoster: ['checkinRoster'] as const,
  checkinModelos: ['checkinModelos'] as const,
  checkinSources: ['checkinSources'] as const,
  checkinSerie: (modeloId: string, medida: string, participanteIds: string[]) =>
    ['checkinSerie', modeloId, medida, participanteIds] as const,
  dashboardChartsAll: (userId: string) => ['dashboardCharts', userId] as const,
  dashboardCharts: (userId: string, period: string, groups: readonly string[] = []) =>
    ['dashboardCharts', userId, period, [...groups].sort().join('|')] as const,
  dashboardGroups: (userId: string) => ['dashboardCharts', userId, 'groups'] as const,
};
