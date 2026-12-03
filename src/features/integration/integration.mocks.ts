import type { AlertaSeed } from '@/features/alerts/alerts.types';
import type { AthleteIntervention } from '@/features/athletes/athletes.types';

import type {
  AtividadeEventoContract,
  CheckinPrescritoContract,
  CheckinRespostaContract,
  IntegrationParticipantSync,
  ParticipantRevokedViewModel,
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
    loteId: 'lote-pre-2026',
    participanteId: 'atl-01',
    nome: 'Pré-temporada',
    abreEm: '2026-11-01T09:00:00-03:00',
    fechaEm: '2026-11-08T09:00:00-03:00',
    lembrete: { modo: 'diario', maximo: 7 },
    status: 'concluida',
  },
  {
    id: 'jan-meio-2026',
    loteId: 'lote-meio-2026',
    participanteId: 'atl-01',
    nome: 'Meio',
    abreEm: '2026-11-28T06:00:00-03:00',
    fechaEm: '2026-12-05T06:00:00-03:00',
    lembrete: { modo: 'diario', maximo: 7 },
    status: 'aberta',
  },
];

/** Janelas criadas em runtime pelo mock de `enviar_smhat2` (mesmo lote). */
const runtimeSmhatJanelas: SmhatJanelaContract[] = [];

export function getSmhatJanelasStore(): SmhatJanelaContract[] {
  return [...MOCK_SMHAT_JANELAS, ...runtimeSmhatJanelas];
}

export function resetSmhatJanelasStore(): void {
  runtimeSmhatJanelas.length = 0;
}

export function appendSmhatJanelas(rows: SmhatJanelaContract[]): void {
  runtimeSmhatJanelas.push(...rows);
}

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

/** Instituição · Figma 168:2 (Renata V.). */
export const MOCK_VINCULO_REVOGADO_INSTITUICAO: VinculoRevogadoContract = {
  participanteId: 'part-revogado',
  instituicaoId: 'inst-escola-demo',
  motivoFim: 'pessoa_revogou',
  revogadoEm: '2026-11-10T18:00:00-03:00',
  apagarColetaEm: '2026-12-10T18:00:00-03:00',
  premiumInstitucionalEncerrado: true,
};

interface ParticipantProfileSeed {
  nome: string;
  grupoLabel: string;
  groupSize: number;
}

const PARTICIPANT_PROFILES: Record<string, ParticipantProfileSeed> = {
  'part-01': { nome: 'Ana C.', grupoLabel: 'Comercial', groupSize: 20 },
  'part-02': { nome: 'Bruno M.', grupoLabel: 'Operações', groupSize: 18 },
  'part-revogado': { nome: 'Renata V.', grupoLabel: 'Comercial', groupSize: 20 },
  'atl-revogado': { nome: 'Henrique T.', grupoLabel: 'Sub-17', groupSize: 12 },
};

/** Histórico clínico que permanece após revogação (alertas encerrados + contatos). */
export const MOCK_PARTICIPANT_ALERT_HISTORY: AlertaSeed[] = [
  {
    id: 'hist-risco-renata',
    participanteId: 'part-revogado',
    nome: 'Renata V.',
    categoria: 'Comercial',
    nivel: 'vermelho',
    origemLabel: 'Risco no chat do Bud (texto)',
    slaLabel: 'reconhecido em 08/11',
    aberto: false,
  },
  {
    id: 'hist-phq2-renata',
    participanteId: 'part-revogado',
    nome: 'Renata V.',
    categoria: 'Comercial',
    nivel: 'ambar',
    origemLabel: 'PHQ-2 ≥ 3 na Pesquisa de saúde',
    slaLabel: 'contato em 03/11',
    aberto: false,
  },
  {
    id: 'hist-cinza-renata',
    participanteId: 'part-revogado',
    nome: 'Renata V.',
    categoria: 'Comercial',
    nivel: 'cinza',
    origemLabel: 'Sem Pesquisa de saúde há mais de 45 dias',
    slaLabel: 'sem prazo',
    aberto: false,
  },
];

export const MOCK_PARTICIPANT_CONTACT_HISTORY: AthleteIntervention[] = [
  {
    id: 'contato-renata-1',
    tipo: 'telefone',
    quando: '2026-11-08T15:20:00-03:00',
    nota: 'Encaminhada ao CAPS da região; combinamos retorno em 7 dias.',
    desfecho: 'encaminhado',
    alertaFechado: { id: 'hist-risco-renata', nivel: 'vermelho' },
    passo3: null,
  },
  {
    id: 'contato-renata-2',
    tipo: 'presencial',
    quando: '2026-11-03T11:00:00-03:00',
    nota: 'Acompanhamento quinzenal combinado.',
    desfecho: 'seguro_com_plano',
    alertaFechado: { id: 'hist-phq2-renata', nivel: 'ambar' },
    passo3: null,
  },
];

const revokedByParticipante = new Map<string, VinculoRevogadoContract>();
let recentDepartures = 0;

export interface AuditoriaAcessoMock {
  acao: string;
  alvoTipo: string;
  alvoId: string;
  payload: Record<string, unknown>;
  criadoEm: string;
}

const auditoriaAcessoLog: AuditoriaAcessoMock[] = [];

export function markVinculoRevogado(row: VinculoRevogadoContract): void {
  const wasActive = !revokedByParticipante.has(row.participanteId);
  revokedByParticipante.set(row.participanteId, row);
  if (wasActive) recentDepartures += 1;
}

export function resetVinculoRevogadoStore(): void {
  revokedByParticipante.clear();
  recentDepartures = 0;
  auditoriaAcessoLog.length = 0;
}

export function getRecentDepartures(): number {
  return recentDepartures;
}

export function consumeRecentDepartures(): number {
  const count = recentDepartures;
  recentDepartures = 0;
  return count;
}

export function recordAuditoriaAcesso(
  acao: string,
  alvoTipo: string,
  alvoId: string,
  payload: Record<string, unknown> = {},
): AuditoriaAcessoMock {
  const entry: AuditoriaAcessoMock = {
    acao,
    alvoTipo,
    alvoId,
    payload,
    criadoEm: new Date().toISOString(),
  };
  auditoriaAcessoLog.unshift(entry);
  return entry;
}

export function getAuditoriaAcessoLog(): readonly AuditoriaAcessoMock[] {
  return auditoriaAcessoLog;
}

export function getVinculoRevogado(participanteId: string): VinculoRevogadoContract | null {
  if (revokedByParticipante.has(participanteId)) {
    return revokedByParticipante.get(participanteId) ?? null;
  }
  if (participanteId === MOCK_VINCULO_REVOGADO.participanteId) return MOCK_VINCULO_REVOGADO;
  if (participanteId === MOCK_VINCULO_REVOGADO_INSTITUICAO.participanteId) {
    return MOCK_VINCULO_REVOGADO_INSTITUICAO;
  }
  return null;
}

export function getParticipantAlertHistory(participanteId: string): AlertaSeed[] {
  return MOCK_PARTICIPANT_ALERT_HISTORY.filter((row) => row.participanteId === participanteId);
}

export function getParticipantContactHistory(participanteId: string): AthleteIntervention[] {
  return MOCK_PARTICIPANT_CONTACT_HISTORY.filter((row) =>
    // Contatos seed da Renata; demais IDs usam a mesma lista só quando o id bate via alertaFechado
    MOCK_PARTICIPANT_ALERT_HISTORY.some(
      (alerta) =>
        alerta.participanteId === participanteId && alerta.id === row.alertaFechado?.id,
    ),
  );
}

export function buildParticipantRevokedView(
  participanteId: string,
): ParticipantRevokedViewModel | null {
  const vinculo = getVinculoRevogado(participanteId);
  if (!vinculo) return null;

  const profile = PARTICIPANT_PROFILES[participanteId] ?? {
    nome: 'Pessoa',
    grupoLabel: 'Grupo',
    groupSize: 5,
  };

  const pendingLabels: string[] = [];
  for (const prescrito of MOCK_CHECKIN_PRESCRITO) {
    if (prescrito.participanteId === participanteId && prescrito.status === 'cancelada') {
      pendingLabels.push(`Check-in ${prescrito.cadencia}`);
    }
  }
  for (const janela of getSmhatJanelasStore()) {
    if (janela.participanteId === participanteId && janela.status === 'cancelada') {
      pendingLabels.push(`Pesquisa · ${janela.nome}`);
    }
  }

  return {
    participanteId,
    nome: profile.nome,
    grupoLabel: profile.grupoLabel,
    groupBefore: profile.groupSize,
    groupAfter: Math.max(0, profile.groupSize - 1),
    pendingLabels,
    vinculo,
  };
}

/** Pedidos pendentes na revogação: check-in e janela SMHAT2 (rastreio saiu em 03/12). */
export function cancelPendingPedidosOnRevoke(participanteId: string): void {
  for (const janela of getSmhatJanelasStore()) {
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
  const revogado = getVinculoRevogado(participanteId);
  return {
    participanteId,
    vinculoAtivo: !revogado,
    vinculoRevogado: revogado,
    smhatJanelas: getSmhatJanelasStore().filter((row) => row.participanteId === participanteId),
    smhatRespostas: MOCK_SMHAT_RESPOSTAS.filter((row) => row.participanteId === participanteId),
    pesquisaSaude: MOCK_PESQUISA_SAUDE.filter((row) => row.participanteId === participanteId),
    checkins: MOCK_CHECKIN_RESPOSTAS.filter((row) =>
      MOCK_CHECKIN_PRESCRITO.some(
        (p) => p.id === row.prescritoId && p.participanteId === participanteId,
      ),
    ),
    prescritos: MOCK_CHECKIN_PRESCRITO.filter((row) => row.participanteId === participanteId),
    rastreios: [],
    usoDiario: MOCK_USO_DIARIO.filter((row) => row.participanteId === participanteId),
    sinaisRisco: MOCK_SINAIS_RISCO.filter((row) => row.participanteId === participanteId),
  };
}
