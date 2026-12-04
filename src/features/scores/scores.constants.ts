/** Versões de cálculo vigentes (canônica §10 · 04/12/2026). */
export const CALCULO_VERSAO_SMHAT2 = 'smhat2-2026.12';
export const CALCULO_VERSAO_CHECKIN = 'checkin-2026.12';
export const CALCULO_VERSAO_SAUDE = 'saude-2026.12';

export const SMHAT_INSTRUMENTOS = [
  'gad7',
  'phq9',
  'assq',
  'edeqs',
  'audit',
  'pcptsd5',
  'cageaid',
] as const;

export type SmhatInstrumento = (typeof SMHAT_INSTRUMENTOS)[number];

export const SMHAT_CORTES: Record<SmhatInstrumento, number> = {
  gad7: 10,
  phq9: 10,
  assq: 8,
  edeqs: 15,
  audit: 8,
  pcptsd5: 3,
  cageaid: 2,
};

/** Piso de DP no check-in (§4). */
export const CHECKIN_DP_PISO_COMPOSTO = 1;
export const CHECKIN_DP_PISO_ITEM = 0.5;
export const CHECKIN_BASE_JANELA = 21;
export const CHECKIN_BASE_MIN = 10;
export const CHECKIN_AZUL_Z = -1.5;
export const CHECKIN_AZUL_SEQUENCIA = 5;
export const AZUL_CARENCIA_DIAS_APOS_FALSO_POSITIVO = 14;

export const ALERTA_REOPEN_FOOTER =
  'Vermelho e âmbar reabrem na hora. Azul precisa de nova sequência de 5 respostas; após falso positivo, 14 dias de carência. Cinza reabre na próxima janela vencida. Um alerta encerrado nunca silencia o atleta.';

export const ALERTA_WHY_TITLE = 'Por que este alerta';
export const ALERTA_WHY_NEVER_SILENCE =
  'Um alerta encerrado nunca silencia o atleta.';
