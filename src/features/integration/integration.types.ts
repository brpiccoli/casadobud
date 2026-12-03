/**
 * Contratos casadobud ↔ Companion (Onda 5).
 * Fonte: Contrato de integração · App Companion ↔ CasadoBud.
 *
 * BLOQUEIO: implementação Companion (budmobile / App v3) está nos cards
 * "App v3 · Integração · …". Este módulo só cobre o lado casadobud —
 * types, mocks de ingest e superfícies de status. Não inventar telas/RPCs do app.
 */

export type IntegrationTrilha = 'comum' | 'clube' | 'instituicao';

export type IntegrationFlowId =
  | 'smhat2_clube'
  | 'pesquisa_saude_instituicao'
  | 'risco_chat'
  | 'checkin_prescrito'
  | 'rastreio_gatilho'
  | 'uso_agregado'
  | 'desvinculo_revogacao';

export type IntegrationSyncState =
  'mock_local' | 'awaiting_companion' | 'ingested' | 'blocked_companion';

/** Outbox → app (casadobud emite; Companion consome via app_pedidos_pendentes). */
export type OutboundEventType =
  | 'smhat.enviada'
  | 'smhat.lembrete'
  | 'checkin.prescrito'
  | 'vinculo.revogado';

/** Ingest ← app (casadobud recebe; Companion grava + outbox). */
export type InboundEventType =
  | 'smhat.item9_positivo'
  | 'smhat.concluida'
  | 'pesquisa_saude.concluida'
  | 'risco.detectado'
  | 'alerta.criado'
  | 'checkin.respondido'
  | 'vinculo.revogado';

export type SmhatInstrumento =
  'gad7' | 'phq9' | 'assq' | 'ede_qs' | 'audit' | 'pc_ptsd5' | 'cage_aid';

export type SmhatLembreteModo = 'diario' | 'nenhum';

/** View v_smhat2_resposta — item 9 só como flag_item9 (nunca valor numérico na UI). */
export interface VSmhat2Resposta {
  janelaId: string;
  participanteId: string;
  instrumento: SmhatInstrumento;
  escore: number;
  banda: string;
  calculoVersao: string;
  /** true quando PHQ-9 item 9 ≥ 1; proibido expor o valor do item. */
  flagItem9: boolean;
  concluidaEm: string | null;
}

/**
 * smhat_janela — só coletiva do Elenco (03/12 #25).
 * Nome livre (Pré-temporada, Meio, Fim, Outra); sem gatilho/clínica.
 */
export interface SmhatJanelaContract {
  id: string;
  loteId: string;
  participanteId: string;
  nome: string;
  abreEm: string;
  fechaEm: string;
  lembrete: { modo: SmhatLembreteModo; maximo: number };
  status: 'agendada' | 'aberta' | 'concluida' | 'expirada' | 'cancelada';
}

export interface PesquisaSaudeContract {
  id: string;
  participanteId: string;
  ciclo: number;
  concluidaEm: string;
  phq2: number;
  gad2: number;
  phq2Positivo: boolean;
  gad2Positivo: boolean;
  qvMobilidade: number;
  qvCuidados: number;
  qvAtividades: number;
  qvDor: number;
  qvAnsiedadeDepressao: number;
  qvRegua: number;
  calculoVersao: string;
}

export type RiscoNivel = 'atencao' | 'alto' | 'iminente';
export type RiscoOrigem = 'chat_texto' | 'chat_voz';

/** v_sinal_risco — sem coluna de conteúdo (Spec G8). */
export interface VSinalRisco {
  deteccaoId: string;
  participanteId: string;
  nivel: RiscoNivel;
  categoria: string;
  urgente: boolean;
  origem: RiscoOrigem;
  detectadoEm: string;
  deteccoes: number;
  classificadorVersao: string;
}

export type CheckinCadenciaContract = 'diario' | '3x_semana' | 'semanal';
export type CheckinContextoContract = 'pos_lesao' | 'viagem' | 'pre_competicao' | 'outro';

export interface CheckinPrescritoContract {
  id: string;
  participanteId: string;
  cadencia: CheckinCadenciaContract;
  diasSemana: number[];
  duracaoSemanas: 2 | 4 | 8;
  contexto: CheckinContextoContract;
  horarioLembrete: string;
  /** Ajustes 03/12 (#14, #24): modelo do check-in e controle dos lembretes. */
  modeloId?: string;
  lembrete?: { horario: string; repetirACadaH: number; maxPorDia: number };
  status: 'ativa' | 'encerrada' | 'cancelada';
  prescritaEm: string;
}

export interface CheckinRespostaContract {
  prescritoId: string;
  dia: string;
  /** Ajustes 03/12 (#14): nulo = Hooper padrão; modelos próprios só trazem `respostas`. */
  modeloId?: string | null;
  /** Hooper padrão. */
  sono?: number;
  fadiga?: number;
  dor?: number;
  estresse?: number;
  humor?: number;
  /** `app_checkin_responder(respostas[])`: uma entrada por item do modelo. */
  respostas?: Array<{ itemId: string; valor: number }>;
  /** Só no modelo padrão. */
  composto: number | null;
  zComposto: number | null;
  diasConsecutivosAbaixo: number;
  geraAzul: boolean;
  respondidoEm: string;
}

export type RastreioInstrumento = 'asrs6' | 'mdq' | 'pgsi' | 'pg13r' | 'ocir' | 'pq16';
export type RastreioOrigem = 'visao_atleta' | 'fila_alertas' | 'chat_casadobud';
export type RastreioStatus =
  'pendente' | 'em_andamento' | 'concluido' | 'recusado' | 'expirado' | 'cancelado';

export interface RastreioContract {
  id: string;
  participanteId: string;
  instrumento: RastreioInstrumento;
  origem: RastreioOrigem;
  motivoPsicologo: string | null;
  status: RastreioStatus;
  escore: number | null;
  positivo: boolean | null;
  motivoRecusa: string | null;
  disparadoEm: string;
  atualizadoEm: string;
}

export interface UsoDiarioContract {
  participanteId: string;
  dia: string;
  conversasTexto: number;
  mensagensPessoa: number;
  sessoesVoz: number;
  minutosVoz: number;
  atividadesConcluidas: number;
  cartaAberta: boolean;
  abriuApp: boolean;
}

export interface AtividadeEventoContract {
  participanteId: string;
  atividade: string;
  evento: 'aberta' | 'concluida';
  ocorridoEm: string;
  duracaoS: number | null;
}

export type VinculoMotivoFim =
  | 'pessoa_revogou'
  | 'instituicao_desvinculou'
  | 'casadobud';

export interface VinculoRevogadoContract {
  participanteId: string;
  instituicaoId: string;
  motivoFim: VinculoMotivoFim;
  revogadoEm: string;
  apagarColetaEm: string | null;
  premiumInstitucionalEncerrado: boolean;
}

export interface IntegrationEnvelope<TPayload> {
  eventType: OutboundEventType | InboundEventType;
  flowId: IntegrationFlowId;
  occurredAt: string;
  correlationId: string;
  payload: TPayload;
}

export interface IntegrationFlowStatus {
  flowId: IntegrationFlowId;
  label: string;
  trilha: IntegrationTrilha;
  state: IntegrationSyncState;
  lastInboundAt: string | null;
  lastOutboundAt: string | null;
  companionCard: string;
  casadobudNotes: string;
  blocker: string;
}

export interface IntegrationIngestResult {
  ok: boolean;
  flowId: IntegrationFlowId;
  message: string;
  createdAlertaId?: string;
  /** Sempre false — conteúdo de chat nunca entra. */
  includesConversationContent: false;
}

export interface IntegrationParticipantSync {
  participanteId: string;
  vinculoAtivo: boolean;
  vinculoRevogado: VinculoRevogadoContract | null;
  smhatJanelas: SmhatJanelaContract[];
  smhatRespostas: VSmhat2Resposta[];
  pesquisaSaude: PesquisaSaudeContract[];
  checkins: CheckinRespostaContract[];
  prescritos: CheckinPrescritoContract[];
  rastreios: RastreioContract[];
  usoDiario: UsoDiarioContract[];
  sinaisRisco: VSinalRisco[];
}

/** Perfil + histórico para visão vínculo revogado (Figma 168:2 / 168:400). */
export interface ParticipantRevokedViewModel {
  participanteId: string;
  nome: string;
  grupoLabel: string;
  groupBefore: number;
  groupAfter: number;
  pendingLabels: string[];
  vinculo: VinculoRevogadoContract;
}
