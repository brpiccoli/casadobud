import { fetchParticipantesClube, registrarAlertaCriado } from '@/features/alerts/alerts.service';
import type { ParticipanteSeed } from '@/features/alerts/alerts.types';
import { enqueueOutboundPedido, ingestCheckinResposta } from '@/features/integration';

import {
  AZUL_SLA_DIAS,
  BASELINE_DIAS,
  HOOPER_MODELO,
  HOOPER_MODELO_ID,
} from './checkins.constants';
import type {
  CheckinChartSource,
  CheckinDiaCalculado,
  CheckinModelo,
  CheckinPedidoPendente,
  CheckinPrescrito,
  CheckinRegistrarRespostaInput,
  CheckinResponderErrorCode,
  CheckinResponderInput,
  CheckinResponderResult,
  CheckinResposta,
  CheckinSerie,
  CheckinSeriePoint,
  CheckinSerieQuery,
  PrescribeCheckinInput,
  PrescribeCheckinResult,
} from './checkins.types';
import {
  addDaysToKey,
  buildCustomItems,
  computeComposto,
  computeFim,
  computeZComposto,
  consecutiveBelowBaseline,
  diasSemanaFor,
  isDayInCadence,
  isStandardModelo,
  isValidScaleValue,
  resolveRecipients,
  shouldCreateAzul,
  toDateKey,
  validatePrescribe,
} from './checkins.utils';

interface CheckinsStore {
  modelos: CheckinModelo[];
  prescricoes: CheckinPrescrito[];
  respostas: CheckinResposta[];
  /** `checkin_resposta` do modelo padrão: composto, z e azul por dia. */
  dias: CheckinDiaCalculado[];
}

function emptyStore(): CheckinsStore {
  return { modelos: [], prescricoes: [], respostas: [], dias: [] };
}

let store: CheckinsStore = emptyStore();

export function resetCheckinsStore(): void {
  store = emptyStore();
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function modeloIdForContract(modelo: CheckinModelo): string | null {
  return isStandardModelo(modelo) ? null : modelo.id;
}

function formatDayLabel(dateKey: string): string {
  const [, month = '', day = ''] = dateKey.split('-');
  return `${day}/${month}`;
}

export class PrescribeCheckinValidationError extends Error {
  readonly codes: string[];

  constructor(codes: string[]) {
    super(`Prescrição inválida: ${codes.join(', ')}`);
    this.codes = codes;
  }
}

/**
 * Mock em memória até as RPCs `prescrever_checkin` / `criar_checkin_modelo`.
 * Funciona sem o app conectado: a prescrição fica gravada e o pedido entra na fila de saída.
 */
export async function fetchCheckinModelos(): Promise<CheckinModelo[]> {
  return [HOOPER_MODELO, ...store.modelos];
}

export function findCheckinModelo(modeloId: string): CheckinModelo | null {
  if (modeloId === HOOPER_MODELO_ID) return HOOPER_MODELO;
  return store.modelos.find((modelo) => modelo.id === modeloId) ?? null;
}

/** Atletas do clube com `prescricaoAtiva` refletindo o que foi prescrito nesta sessão. */
export async function fetchCheckinRoster(): Promise<ParticipanteSeed[]> {
  const participantes = await fetchParticipantesClube();
  const ativos = new Set(
    store.prescricoes.filter((item) => item.estado === 'ativa').map((item) => item.participanteId),
  );
  return participantes.map((item) =>
    ativos.has(item.id) ? { ...item, prescricaoAtiva: true } : item,
  );
}

export async function prescribeCheckin(
  input: PrescribeCheckinInput,
  now: Date = new Date(),
): Promise<PrescribeCheckinResult> {
  const participantes = await fetchCheckinRoster();
  const recipients = resolveRecipients(input.alvo, participantes);
  const errors = validatePrescribe(input, recipients.length, now);
  if (errors.length > 0) throw new PrescribeCheckinValidationError(errors);

  const existing = input.novoModelo ? null : findCheckinModelo(input.modeloId);
  if (!input.novoModelo && !existing)
    throw new PrescribeCheckinValidationError(['modelo_invalido']);

  const modelo: CheckinModelo =
    existing ??
    ({
      id: newId('modelo'),
      tipo: 'personalizado',
      nome: input.novoModelo?.nome.trim() ?? '',
      itens: buildCustomItems(input.novoModelo?.itens ?? []),
    } satisfies CheckinModelo);
  if (!existing) store.modelos = [...store.modelos, modelo];

  const loteId = newId('lote');
  const inicio = new Date(input.inicio).toISOString();
  const fim = computeFim(inicio, input.duracaoSemanas);
  const recipientIds = new Set(recipients.map((item) => item.id));
  const substituidos = recipients.filter((item) => item.prescricaoAtiva).map((item) => item.id);

  store.prescricoes = store.prescricoes.map((item) =>
    item.estado === 'ativa' && recipientIds.has(item.participanteId)
      ? { ...item, estado: 'cancelada' }
      : item,
  );

  const prescricoes = recipients.map<CheckinPrescrito>((participante) => ({
    id: newId('presc'),
    loteId,
    participanteId: participante.id,
    modeloId: modelo.id,
    cadencia: input.cadencia,
    diasSemana: diasSemanaFor(input.cadencia),
    duracaoSemanas: input.duracaoSemanas,
    contexto: input.contexto,
    contextoOutro: input.contexto === 'outro' ? input.contextoOutro.trim() : null,
    lembrete: { ...input.lembrete },
    inicio,
    fim,
    estado: 'ativa',
  }));
  store.prescricoes = [...store.prescricoes, ...prescricoes];

  enqueueOutboundPedido('checkin.prescrito', {
    loteId,
    modelo: {
      id: modeloIdForContract(modelo),
      tipo: modelo.tipo,
      nome: modelo.nome,
      itens: modelo.itens.map((item) => ({ id: item.id, rotulo: item.label, escala: 7 })),
    },
    prescricoes: prescricoes.map((item) => ({
      id: item.id,
      participanteId: item.participanteId,
      modeloId: modeloIdForContract(modelo),
      cadencia: item.cadencia,
      diasSemana: item.diasSemana,
      duracaoSemanas: item.duracaoSemanas,
      contexto: item.contexto,
      contextoOutro: item.contextoOutro,
      lembrete: item.lembrete,
      inicio: item.inicio,
      fim: item.fim,
    })),
  });

  return { loteId, modelo, prescricoes, substituidos };
}

export interface AthleteCheckinPrescricao {
  prescricao: CheckinPrescrito;
  modelo: CheckinModelo;
  respostas: CheckinResposta[];
}

/** Cancela check-ins ativos na revogação (pedidos pendentes → cancelados). Sem rastreio. */
export function cancelActiveCheckinsForParticipante(participanteId: string): number {
  let cancelled = 0;
  store.prescricoes = store.prescricoes.map((item) => {
    if (item.participanteId !== participanteId || item.estado !== 'ativa') return item;
    cancelled += 1;
    return { ...item, estado: 'cancelada' };
  });
  return cancelled;
}

/** Prescrições do atleta nesta sessão (ativas primeiro). Alimenta a Visão do atleta. */
export function listAthleteCheckins(participanteId: string): AthleteCheckinPrescricao[] {
  return store.prescricoes
    .filter((item) => item.participanteId === participanteId && item.estado !== 'cancelada')
    .flatMap((prescricao) => {
      const modelo = findCheckinModelo(prescricao.modeloId);
      if (!modelo) return [];
      return [
        {
          prescricao,
          modelo,
          respostas: store.respostas.filter((item) => item.prescricaoId === prescricao.id),
        },
      ];
    })
    .sort(
      (a, b) => Number(b.prescricao.estado === 'ativa') - Number(a.prescricao.estado === 'ativa'),
    );
}

/**
 * Mock de `checkin.respondido`: toda resposta é gravada por item e nunca descartada.
 * No Companion o app chama `app_checkin_responder`.
 */
export function recordCheckinResposta(input: CheckinRegistrarRespostaInput): CheckinResposta[] {
  const prescricao = store.prescricoes.find((item) => item.id === input.prescricaoId);
  if (!prescricao) return [];
  const modelo = findCheckinModelo(prescricao.modeloId);
  if (!modelo) return [];
  const rows = modelo.itens.flatMap((item) => {
    const valor = input.valores[item.id];
    if (valor === undefined || !isValidScaleValue(valor)) return [];
    return [
      {
        prescricaoId: prescricao.id,
        modeloId: modelo.id,
        participanteId: prescricao.participanteId,
        data: input.data,
        itemId: item.id,
        valor,
      } satisfies CheckinResposta,
    ];
  });
  store.respostas = [...store.respostas, ...rows];
  return rows;
}

/** Catálogo da fonte "Check-in prescrito" (Novo gráfico e `obter_serie`). */
export async function fetchCheckinChartSources(): Promise<CheckinChartSource[]> {
  const modelos = await fetchCheckinModelos();
  const usados = new Set(store.prescricoes.map((item) => item.modeloId));
  return modelos
    .filter((modelo) => isStandardModelo(modelo) || usados.has(modelo.id))
    .map((modelo) => ({
      modeloId: modelo.id,
      nome: modelo.nome,
      tipo: modelo.tipo,
      itens: modelo.itens,
      respostas: store.respostas.filter((item) => item.modeloId === modelo.id).length,
      temZAzul: isStandardModelo(modelo),
    }));
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

function averageByDay(entries: Array<{ data: string; valor: number }>): CheckinSeriePoint[] {
  const byDay = new Map<string, number[]>();
  entries.forEach((entry) =>
    byDay.set(entry.data, [...(byDay.get(entry.data) ?? []), entry.valor]),
  );
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, values]) => ({
      rotulo: formatDayLabel(data),
      data,
      valor: roundTenth(values.reduce((sum, value) => sum + value, 0) / values.length),
    }));
}

/**
 * Série diária de um item ou do composto (`fn_checkin_serie`).
 * Item: média bruta. Composto: soma 5–35 por atleta no modelo padrão, média dos itens no modelo próprio.
 * O z do composto (`zPontos`) existe só no modelo padrão e é o calculado pelo servidor.
 */
export async function fetchCheckinSerie(query: CheckinSerieQuery): Promise<CheckinSerie> {
  const modelo = findCheckinModelo(query.modeloId);
  const standard = modelo ? isStandardModelo(modelo) : false;
  const isComposto = query.medida === 'composto';
  const rows = store.respostas.filter(
    (item) =>
      item.modeloId === query.modeloId &&
      query.participanteIds.includes(item.participanteId) &&
      (isComposto || item.itemId === query.medida),
  );

  const entries =
    standard && isComposto
      ? sumByParticipantDay(rows)
      : rows.map((row) => ({ data: row.data, valor: row.valor }));
  const zPontos =
    standard && isComposto
      ? averageByDay(
          store.dias.flatMap((dia) =>
            query.participanteIds.includes(dia.participanteId) && dia.zComposto !== null
              ? [{ data: dia.data, valor: dia.zComposto }]
              : [],
          ),
        )
      : [];

  return {
    modeloId: query.modeloId,
    medida: query.medida,
    temZAzul: standard,
    pontos: averageByDay(entries),
    zPontos,
  };
}

function sumByParticipantDay(rows: CheckinResposta[]): Array<{ data: string; valor: number }> {
  const totals = new Map<string, { data: string; valor: number }>();
  rows.forEach((row) => {
    const key = `${row.participanteId}|${row.data}`;
    const current = totals.get(key);
    totals.set(key, { data: row.data, valor: (current?.valor ?? 0) + row.valor });
  });
  return [...totals.values()];
}

export class CheckinResponderError extends Error {
  readonly code: CheckinResponderErrorCode;

  constructor(code: CheckinResponderErrorCode) {
    super(`Resposta recusada: ${code}`);
    this.code = code;
  }
}

/**
 * Simula `app_pedidos_pendentes()` (tipo check-in): o que o app mostra no dia.
 * Só prescrições ativas, no dia da cadência e ainda sem resposta.
 */
export function listPedidosPendentes(participanteId: string, dia: string): CheckinPedidoPendente[] {
  return store.prescricoes.flatMap((prescricao) => {
    if (prescricao.participanteId !== participanteId || prescricao.estado !== 'ativa') return [];
    if (!isDayInCadence(prescricao, dia)) return [];
    const respondido = store.respostas.some(
      (item) => item.prescricaoId === prescricao.id && item.data === dia,
    );
    const modelo = findCheckinModelo(prescricao.modeloId);
    if (respondido || !modelo) return [];
    return [
      {
        prescricaoId: prescricao.id,
        dia,
        fim: prescricao.fim,
        modelo: {
          id: modelo.id,
          nome: modelo.nome,
          itens: modelo.itens.map((item) => ({
            id: item.id,
            rotulo: item.label,
            escala: 7 as const,
          })),
        },
        lembrete: prescricao.lembrete,
      },
    ];
  });
}

function hasExactItems(prescricaoItens: string[], received: CheckinResponderInput['respostas']) {
  const expected = [...prescricaoItens].sort();
  const sent = received.map((item) => item.itemId).sort();
  return expected.length === sent.length && expected.every((id, index) => id === sent[index]);
}

/**
 * Simula `app_checkin_responder(prescricao_id, respostas[])` e o ingest de `checkin.respondido`.
 * Toda resposta é gravada por item. No modelo padrão calcula composto, z (base de 21 dias, mínimo 10)
 * e cria o azul com 5 respostas seguidas em z ≤ −1,5. Modelos próprios só guardam a média bruta.
 */
export async function respondCheckin(
  input: CheckinResponderInput,
  now: Date = new Date(),
): Promise<CheckinResponderResult> {
  const prescricao = store.prescricoes.find(
    (item) => item.id === input.prescricaoId && item.estado === 'ativa',
  );
  const modelo = prescricao ? findCheckinModelo(prescricao.modeloId) : null;
  if (!prescricao || !modelo) throw new CheckinResponderError('nao_encontrado');
  if (input.dia > toDateKey(now)) throw new CheckinResponderError('dia_invalido');
  if (!isDayInCadence(prescricao, input.dia)) throw new CheckinResponderError('fora_da_cadencia');
  if (
    !hasExactItems(
      modelo.itens.map((item) => item.id),
      input.respostas,
    ) ||
    input.respostas.some((item) => !isValidScaleValue(item.valor))
  ) {
    throw new CheckinResponderError('resposta_invalida');
  }
  if (
    store.respostas.some((item) => item.prescricaoId === prescricao.id && item.data === input.dia)
  ) {
    throw new CheckinResponderError('ja_respondido');
  }

  recordCheckinResposta({
    prescricaoId: prescricao.id,
    data: input.dia,
    valores: Object.fromEntries(input.respostas.map((item) => [item.itemId, item.valor])),
  });

  const standard = isStandardModelo(modelo);
  const composto = standard ? computeComposto(input.respostas.map((item) => item.valor)) : null;
  let zComposto: number | null = null;
  let consecutivas = 0;

  if (composto !== null) {
    const anteriores = store.dias
      .filter((dia) => dia.participanteId === prescricao.participanteId && dia.data < input.dia)
      .sort((a, b) => b.data.localeCompare(a.data));
    const baselineStart = addDaysToKey(input.dia, -BASELINE_DIAS);
    zComposto = computeZComposto(
      composto,
      anteriores.filter((dia) => dia.data >= baselineStart).map((dia) => dia.composto),
    );
    consecutivas = consecutiveBelowBaseline(
      zComposto,
      anteriores.map((dia) => dia.zComposto),
    );
    store.dias = [
      ...store.dias,
      {
        prescricaoId: prescricao.id,
        participanteId: prescricao.participanteId,
        data: input.dia,
        composto,
        zComposto,
        diasConsecutivosAbaixo: consecutivas,
        geraAzul: shouldCreateAzul(consecutivas),
      },
    ];
  }

  const geraAzul = shouldCreateAzul(consecutivas);
  const ingest = ingestCheckinResposta({
    prescritoId: prescricao.id,
    dia: input.dia,
    modeloId: modeloIdForContract(modelo),
    respostas: input.respostas,
    composto,
    zComposto,
    diasConsecutivosAbaixo: consecutivas,
    geraAzul,
    respondidoEm: now.toISOString(),
  });

  const participante = geraAzul
    ? (await fetchCheckinRoster()).find((item) => item.id === prescricao.participanteId)
    : null;
  const alerta =
    geraAzul && participante && ingest.createdAlertaId
      ? registrarAlertaCriado({
          id: ingest.createdAlertaId,
          participanteId: participante.id,
          nome: participante.nomeCurto,
          categoria: participante.categoria,
          nivel: 'azul',
          origemLabel: `bem-estar abaixo do habitual · ${consecutivas} respostas seguidas`,
          slaLabel: `prazo de ${AZUL_SLA_DIAS} dias`,
          aberto: true,
        })
      : null;

  return {
    prescricaoId: prescricao.id,
    participanteId: prescricao.participanteId,
    modeloId: modelo.id,
    dia: input.dia,
    composto,
    zComposto,
    diasConsecutivosAbaixo: consecutivas,
    geraAzul,
    alertaId: alerta?.id ?? null,
  };
}
