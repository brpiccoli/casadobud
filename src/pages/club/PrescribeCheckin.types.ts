export interface PrescribeCheckinLocationState {
  origem?: 'dashboard' | 'visao_atleta' | 'semaforo';
  participanteId?: string;
}

export type CheckinCadencia = 'diario' | '3x_semana' | 'semanal';
export type CheckinContexto = 'pos_lesao' | 'viagem' | 'pre_competicao' | 'outro';
export type CheckinDuracao = 2 | 4 | 8;
