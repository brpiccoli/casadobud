export interface RastreioOpcionalLocationState {
  origem?: 'visao_atleta' | 'fila_alertas' | 'chat_casadobud';
  participanteId?: string;
}

export type RastreioInstrumento = 'asrs6' | 'mdq' | 'pgsi' | 'pg13r' | 'ocir' | 'pq16';
