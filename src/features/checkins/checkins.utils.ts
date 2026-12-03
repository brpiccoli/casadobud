import type { ParticipanteSeed } from '@/features/alerts/alerts.types';

import {
  AZUL_RESPOSTAS_SEGUIDAS,
  BASELINE_MIN_RESPOSTAS,
  CADENCIA_DIAS_SEMANA,
  CHECKIN_SCALE_MAX,
  CHECKIN_SCALE_MIN,
  CONTEXTO_OUTRO_MAX_LENGTH,
  CUSTOM_ITEM_MAX_LENGTH,
  CUSTOM_MODELO_MAX_ITEMS,
  CUSTOM_MODELO_NAME_MAX_LENGTH,
  HOOPER_MODELO_ID,
  LEMBRETE_MAX_OPTIONS,
  LEMBRETE_REPETIR_OPTIONS,
  SECONDS_PER_ITEM,
  START_DATE_OPTIONS_COUNT,
  Z_AZUL,
} from './checkins.constants';
import type {
  CheckinAlvo,
  CheckinCadencia,
  CheckinDuracao,
  CheckinLembrete,
  CheckinModelo,
  CheckinModeloItem,
  CheckinPrescrito,
  CheckinResposta,
  PrescribeCheckinError,
  PrescribeCheckinInput,
} from './checkins.types';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const DAY_MS = 24 * 60 * 60 * 1000;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isStandardModelo(modelo: Pick<CheckinModelo, 'id'>): boolean {
  return modelo.id === HOOPER_MODELO_ID;
}

export function estimateSeconds(itemCount: number): number {
  return Math.ceil((itemCount * SECONDS_PER_ITEM) / 5) * 5;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Sono, fadiga, dor" — como o atleta vê a lista no card Check-in de hoje. */
export function itemsLabel(labels: string[]): string {
  return labels
    .map((label, index) => (index === 0 ? upperFirst(label) : lowerFirst(label)))
    .join(', ');
}

export function modeloSummary(modelo: Pick<CheckinModelo, 'itens'>): string {
  const count = modelo.itens.length;
  const noun = count === 1 ? 'item' : 'itens';
  const labels = modelo.itens.map((item) => lowerFirst(item.label)).join(', ');
  return `${count} ${noun} · ${estimateSeconds(count)} seg · ${labels}`;
}

export function cleanItemLabels(labels: string[]): string[] {
  return labels
    .map((label) => label.trim().replace(/\s+/g, ' '))
    .filter((label) => label.length > 0);
}

export function buildCustomItems(labels: string[]): CheckinModeloItem[] {
  return cleanItemLabels(labels).map((label, index) => ({ id: `item-${index + 1}`, label }));
}

export function diasSemanaFor(cadencia: CheckinCadencia): number[] {
  return [...CADENCIA_DIAS_SEMANA[cadencia]];
}

/** `fim` = início + semanas × 7 dias. */
export function computeFim(inicioIso: string, semanas: CheckinDuracao): string {
  return new Date(new Date(inicioIso).getTime() + semanas * 7 * DAY_MS).toISOString();
}

/** Dias em que o atleta deve responder, do início até `until` (ou o fim da prescrição). */
export function scheduledDays(
  prescricao: Pick<CheckinPrescrito, 'inicio' | 'fim' | 'diasSemana'>,
  until?: Date,
): number {
  const start = startOfDay(new Date(prescricao.inicio));
  const end = startOfDay(new Date(prescricao.fim));
  const limit = until && until < end ? until : end;
  let count = 0;
  for (
    let day = start;
    day < limit;
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  ) {
    const isoWeekday = day.getDay() === 0 ? 7 : day.getDay();
    if (prescricao.diasSemana.includes(isoWeekday)) count += 1;
  }
  return count;
}

export function daysRemaining(fimIso: string, now: Date): number {
  return Math.max(0, Math.ceil((new Date(fimIso).getTime() - now.getTime()) / DAY_MS));
}

function toDateId(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toDateKey(date: Date): string {
  return toDateId(date);
}

export interface StartDateOption {
  /** yyyy-mm-dd local */
  id: string;
  label: string;
}

export function buildStartDateOptions(now: Date): StartDateOption[] {
  return Array.from({ length: START_DATE_OPTIONS_COUNT }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const day = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
    const label =
      offset === 0
        ? `Hoje, ${day}`
        : offset === 1
          ? `Amanhã, ${day}`
          : `${WEEKDAYS[date.getDay()]}, ${day}`;
    return { id: toDateId(date), label };
  });
}

export function combineStart(dateId: string, time: string): Date | null {
  if (!TIME_PATTERN.test(time)) return null;
  const [year = Number.NaN, month = Number.NaN, day = Number.NaN] = dateId.split('-').map(Number);
  const [hours = Number.NaN, minutes = Number.NaN] = time.split(':').map(Number);
  if ([year, month, day, hours, minutes].some((value) => Number.isNaN(value))) return null;
  return new Date(year, month - 1, day, hours, minutes);
}

/** "Hoje · 09:00", "Amanhã · 09:00" ou "5 dez · 09:00". */
export function startPillLabel(dateId: string, time: string, now: Date): string {
  const today = toDateId(now);
  const tomorrow = toDateId(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  if (dateId === today) return `Hoje · ${time}`;
  if (dateId === tomorrow) return `Amanhã · ${time}`;
  const date = combineStart(dateId, '00:00');
  if (!date) return `${dateId} · ${time}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]} · ${time}`;
}

export function lembreteHorarioLabel(lembrete: CheckinLembrete): string {
  return `Horário ${lembrete.horario}`;
}

export function lembreteRepetirLabel(hours: number): string {
  return `Repetir a cada ${hours} h até responder`;
}

export function lembreteMaxLabel(max: number): string {
  return `Máximo ${max} por dia`;
}

/** Horários dos pushes de um dia sem resposta. 09h00 / 4 h / máx. 3 → 09:00, 13:00, 17:00. */
export function reminderSchedule(lembrete: CheckinLembrete): string[] {
  const [hours = 0, minutes = 0] = lembrete.horario.split(':').map(Number);
  const first = hours * 60 + minutes;
  return Array.from(
    { length: lembrete.maxPorDia },
    (_, index) => first + index * lembrete.repetirACadaH * 60,
  )
    .filter((total) => total < 24 * 60)
    .map(
      (total) =>
        `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`,
    );
}

export function isLembreteValido(lembrete: CheckinLembrete): boolean {
  return (
    TIME_PATTERN.test(lembrete.horario) &&
    LEMBRETE_REPETIR_OPTIONS.includes(lembrete.repetirACadaH) &&
    LEMBRETE_MAX_OPTIONS.includes(lembrete.maxPorDia)
  );
}

export function resolveRecipients(
  alvo: CheckinAlvo,
  participantes: ParticipanteSeed[],
): ParticipanteSeed[] {
  if (alvo.tipo === 'categoria') {
    return participantes.filter((item) => item.categoria === alvo.categoria);
  }
  return participantes.filter((item) => alvo.ids.includes(item.id));
}

export function recipientsLabel(recipients: ParticipanteSeed[]): string {
  if (recipients.length === 1) return recipients[0]?.nomeCurto ?? '';
  return `${recipients.length} atletas`;
}

export function prescribeSuccessMessage(recipients: ParticipanteSeed[]): string {
  return `Check-in prescrito para ${recipientsLabel(recipients)}`;
}

export function substitutionNotice(count: number): string {
  return count === 1
    ? '1 atleta já tem um check-in ativo. A nova prescrição substitui a anterior.'
    : `${count} atletas já têm um check-in ativo. A nova prescrição substitui a anterior.`;
}

export function validateCustomModelo(nome: string, itens: string[]): PrescribeCheckinError[] {
  const errors: PrescribeCheckinError[] = [];
  const cleanName = nome.trim();
  if (cleanName.length === 0 || cleanName.length > CUSTOM_MODELO_NAME_MAX_LENGTH) {
    errors.push('modelo_invalido');
  }
  const labels = cleanItemLabels(itens);
  if (
    labels.length === 0 ||
    labels.length > CUSTOM_MODELO_MAX_ITEMS ||
    labels.some((label) => label.length > CUSTOM_ITEM_MAX_LENGTH)
  ) {
    errors.push('itens_invalidos');
  }
  return errors;
}

export function validatePrescribe(
  input: PrescribeCheckinInput,
  recipientsCount: number,
  now: Date,
): PrescribeCheckinError[] {
  const errors: PrescribeCheckinError[] = [];
  if (recipientsCount === 0) errors.push('sem_destinatarios');
  if (input.novoModelo) {
    errors.push(...validateCustomModelo(input.novoModelo.nome, input.novoModelo.itens));
  }
  const inicio = new Date(input.inicio);
  if (Number.isNaN(inicio.getTime()) || inicio < startOfDay(now)) errors.push('inicio_invalido');
  if (
    input.contexto === 'outro' &&
    (input.contextoOutro.trim().length === 0 ||
      input.contextoOutro.trim().length > CONTEXTO_OUTRO_MAX_LENGTH)
  ) {
    errors.push('contexto_outro_obrigatorio');
  }
  if (!isLembreteValido(input.lembrete)) errors.push('lembrete_invalido');
  return errors;
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function isValidScaleValue(value: number): boolean {
  return Number.isInteger(value) && value >= CHECKIN_SCALE_MIN && value <= CHECKIN_SCALE_MAX;
}

/** Média bruta por item (modelos personalizados: sem z, sem composto, sem azul). */
export function rawAverageByItem(respostas: CheckinResposta[]): Map<string, number> {
  const grouped = new Map<string, number[]>();
  respostas.forEach((resposta) => {
    grouped.set(resposta.itemId, [...(grouped.get(resposta.itemId) ?? []), resposta.valor]);
  });
  return new Map(
    [...grouped.entries()].map(([itemId, values]) => [itemId, Math.round(mean(values) * 10) / 10]),
  );
}

function standardDeviation(values: number[]): number {
  const average = mean(values);
  return Math.sqrt(
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1),
  );
}

/** Composto do modelo padrão: soma dos 5 itens (5 a 35). */
export function computeComposto(valores: number[]): number {
  return valores.reduce((sum, value) => sum + value, 0);
}

/**
 * z do composto contra a linha de base dos 21 dias anteriores (mínimo 10 respostas, desvio amostral).
 * Sem base suficiente ou sem variação, não há z.
 */
export function computeZComposto(composto: number, baseline: number[]): number | null {
  if (baseline.length < BASELINE_MIN_RESPOSTAS) return null;
  const deviation = standardDeviation(baseline);
  if (deviation === 0) return null;
  return Math.round(((composto - mean(baseline)) / deviation) * 100) / 100;
}

export function isBelowBaseline(z: number | null): boolean {
  return z !== null && z <= Z_AZUL;
}

/** Respostas seguidas com z ≤ −1,5 contando a de hoje. `previous` vem do mais recente para o mais antigo. */
export function consecutiveBelowBaseline(z: number | null, previous: Array<number | null>): number {
  if (!isBelowBaseline(z)) return 0;
  const brokenAt = previous.findIndex((value) => !isBelowBaseline(value));
  return 1 + (brokenAt === -1 ? previous.length : brokenAt);
}

export function shouldCreateAzul(consecutive: number): boolean {
  return consecutive >= AZUL_RESPOSTAS_SEGUIDAS;
}

export function addDaysToKey(dateKey: string, days: number): string {
  const [year = 0, month = 1, day = 1] = dateKey.split('-').map(Number);
  return toDateId(new Date(year, month - 1, day + days));
}

function isoWeekday(dateKey: string): number {
  const [year = 0, month = 1, day = 1] = dateKey.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).getDay();
  return weekday === 0 ? 7 : weekday;
}

/** O dia cai na cadência e dentro de início → fim (fim exclusivo). */
export function isDayInCadence(
  prescricao: Pick<CheckinPrescrito, 'inicio' | 'fim' | 'diasSemana'>,
  dateKey: string,
): boolean {
  if (dateKey < toDateId(new Date(prescricao.inicio))) return false;
  if (dateKey >= toDateId(new Date(prescricao.fim))) return false;
  return prescricao.diasSemana.includes(isoWeekday(dateKey));
}
