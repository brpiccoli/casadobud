import type {
  AtividadeEventoContract,
  CheckinPrescritoContract,
  CheckinRespostaContract,
  IntegrationParticipantSync,
  PesquisaSaudeContract,
  RastreioContract,
  SmhatJanelaContract,
  UsoDiarioContract,
  VinculoRevogadoContract,
  VSinalRisco,
  VSmhat2Resposta,
} from './integration.types';

export const MOCK_SMHAT_JANELAS: SmhatJanelaContract[] = [
  {
    id: 'jan-pre-2026',
    participanteId: 'atl-01',
    tipo: 'pre',
    abreEm: '2026-11-01T09:00:00-03:00',
    status: 'concluida',
  },
  {
    id: 'jan-meio-2026',
    participanteId: 'atl-01',
    tipo: 'meio',
    abreEm: '2026-11-28T06:00:00-03:00',
    status: 'aberta',
  },
];

export const MOCK_SMHAT_RESPOSTAS: VSmhat2Resposta[] = [
  {
    janelaId: 'jan-pre-2026',
    participanteId: 'atl-01',
    instrumento: 'gad7',
    escore: 8,
    banda: 'leve',
    calculoVersao: 'smhat2_v1',
    flagItem9: false,
    concluidaEm: '2026-11-02T14:20:00-03:00',
  },
  {
    janelaId: 'jan-pre-2026',
    participanteId: 'atl-01',
    instrumento: 'phq9',
    escore: 11,
    banda: 'moderado',
    calculoVersao: 'smhat2_v1',
    flagItem9: true,
    concluidaEm: '2026-11-02T14:22:00-03:00',
  },
];

export const MOCK_PESQUISA_SAUDE: PesquisaSaudeContract[] = [
  {
    id: 'ps-01',
    participanteId: 'part-01',
    ciclo: 3,
    concluidaEm: '2026-11-18T10:00:00-03:00',
    phq2: 2,
    gad2: 3,
    phq2Positivo: false,
    gad2Positivo: true,
    qvMobilidade: 1,
    qvCuidados: 1,
    qvAtividades: 2,
    qvDor: 2,
    qvAnsiedadeDepressao: 2,
    qvRegua: 70,
    calculoVersao: 'ps_v1',
  },
];

export const MOCK_CHECKIN_PRESCRITO: CheckinPrescritoContract[] = [
  {
    id: 'chk-presc-01',
    participanteId: 'atl-01',
    cadencia: '3x_semana',
    diasSemana: [1, 3, 5],
    duracaoSemanas: 4,
    contexto: 'pos_lesao',
    horarioLembrete: '09:00',
    status: 'ativa',
    prescritaEm: '2026-11-20T11:00:00-03:00',
  },
];

export const MOCK_CHECKIN_RESPOSTAS: CheckinRespostaContract[] = [
  {
    prescritoId: 'chk-presc-01',
    dia: '2026-11-24',
    sono: 4,
    fadiga: 5,
    dor: 4,
    estresse: 5,
    humor: 4,
    composto: 22,
    zComposto: -0.4,
    diasConsecutivosAbaixo: 0,
    geraAzul: false,
    respondidoEm: '2026-11-24T09:12:00-03:00',
  },
];

export const MOCK_RASTREIOS: RastreioContract[] = [
  {
    id: 'rast-pgsi-01',
    participanteId: 'atl-01',
    instrumento: 'pgsi',
    origem: 'fila_alertas',
    motivoPsicologo: 'Sinais de jogo na conversa clínica',
    status: 'pendente',
    escore: null,
    positivo: null,
    motivoRecusa: null,
    disparadoEm: '2026-11-29T16:00:00-03:00',
    atualizadoEm: '2026-11-29T16:00:00-03:00',
  },
];

export const MOCK_USO_DIARIO: UsoDiarioContract[] = [
  {
    participanteId: 'part-01',
    dia: '2026-11-28',
    conversasTexto: 2,
    mensagensPessoa: 14,
    sessoesVoz: 1,
    minutosVoz: 8,
    atividadesConcluidas: 1,
    cartaAberta: true,
    abriuApp: true,
  },
];

export const MOCK_ATIVIDADE_EVENTOS: AtividadeEventoContract[] = [
  {
    participanteId: 'part-01',
    atividade: 'respiracao',
    evento: 'concluida',
    ocorridoEm: '2026-11-28T20:10:00-03:00',
    duracaoS: 180,
  },
];

export const MOCK_SINAIS_RISCO: VSinalRisco[] = [
  {
    deteccaoId: 'risco-01',
    participanteId: 'atl-02',
    nivel: 'alto',
    categoria: 'ideacao_suicida',
    urgente: false,
    origem: 'chat_texto',
    detectadoEm: '2026-11-29T22:41:00-03:00',
    deteccoes: 1,
    classificadorVersao: 'risco_ptbr_v1+gpt41mini',
  },
];

export const MOCK_VINCULO_REVOGADO: VinculoRevogadoContract = {
  participanteId: 'atl-revogado',
  instituicaoId: 'inst-clube-demo',
  motivoFim: 'pessoa_revogou',
  revogadoEm: '2026-11-25T18:00:00-03:00',
  apagarColetaEm: '2026-12-25T18:00:00-03:00',
  premiumInstitucionalEncerrado: true,
};

const revokedByParticipante = new Map<string, VinculoRevogadoContract>();

export function markVinculoRevogado(row: VinculoRevogadoContract): void {
  revokedByParticipante.set(row.participanteId, row);
}

export function resetVinculoRevogadoStore(): void {
  revokedByParticipante.clear();
}

/** Pedidos pendentes na revogação: check-in e janela SMHAT2 (rastreio saiu em 03/12). */
export function cancelPendingPedidosOnRevoke(participanteId: string): void {
  for (const janela of MOCK_SMHAT_JANELAS) {
    if (janela.participanteId !== participanteId) continue;
    if (janela.status === 'agendada' || janela.status === 'aberta') {
      janela.status = 'cancelada';
    }
  }
  for (const prescrito of MOCK_CHECKIN_PRESCRITO) {
    if (prescrito.participanteId !== participanteId) continue;
    if (prescrito.status === 'ativa') {
      prescrito.status = 'cancelada';
    }
  }
}

export function mockParticipantSync(participanteId: string): IntegrationParticipantSync {
  const revogado =
    revokedByParticipante.get(participanteId) ??
    (participanteId === MOCK_VINCULO_REVOGADO.participanteId ? MOCK_VINCULO_REVOGADO : null);
  return {
    participanteId,
    vinculoAtivo: !revogado,
    vinculoRevogado: revogado,
    smhatJanelas: MOCK_SMHAT_JANELAS.filter((row) => row.participanteId === participanteId),
    smhatRespostas: MOCK_SMHAT_RESPOSTAS.filter((row) => row.participanteId === participanteId),
    pesquisaSaude: MOCK_PESQUISA_SAUDE.filter((row) => row.participanteId === participanteId),
    checkins: MOCK_CHECKIN_RESPOSTAS.filter((row) =>
      MOCK_CHECKIN_PRESCRITO.some(
        (p) => p.id === row.prescritoId && p.participanteId === participanteId,
      ),
    ),
    prescritos: MOCK_CHECKIN_PRESCRITO.filter((row) => row.participanteId === participanteId),
    rastreios: MOCK_RASTREIOS.filter((row) => row.participanteId === participanteId),
    usoDiario: MOCK_USO_DIARIO.filter((row) => row.participanteId === participanteId),
    sinaisRisco: MOCK_SINAIS_RISCO.filter((row) => row.participanteId === participanteId),
  };
}
