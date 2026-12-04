import {
  ALERT_LEVEL_LABELS,
  BASELINE_WINDOW_DAYS,
  INTERVENTION_OUTCOME_SUMMARY,
  INTERVENTION_TYPE_SHORT_LABELS,
  MAX_INTERVENTION_NOTE_LENGTH,
  PASSO3_AXES,
  PASSO3_OUTCOME_OPTIONS,
} from './athletes.constants';
import type {
  AthleteCheckinSeries,
  AthleteIntervention,
  IntervencaoDesfecho,
  IntervencaoTipo,
  Passo3Avaliacao,
  Passo3Desfecho,
  Passo3Eixos,
} from './athletes.types';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function formatDayMonth(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function formatClock(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatInterventionWhen(iso: string, now: Date): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  if (isSameDay(date, now)) return `Hoje ${formatClock(date)}`;
  return formatDayMonth(date);
}

export function formatInterventionTitle(
  intervention: Pick<AthleteIntervention, 'quando' | 'tipo'>,
  now: Date,
): string {
  return `${formatInterventionWhen(intervention.quando, now)} · ${INTERVENTION_TYPE_SHORT_LABELS[intervention.tipo]}`;
}

export function formatAlertCount(count: number): string {
  return count === 1 ? '1 alerta aberto' : `${count} alertas abertos`;
}

/** Chip do cabeçalho quando há reabertura (Figma 232:2). */
export function formatOpenAlertChip(
  alertas: Array<{ nivel: string; reaberturaN?: number }>,
): string {
  const aberto = alertas[0];
  if (!aberto) return formatAlertCount(0);
  if ((aberto.reaberturaN ?? 0) > 0) {
    const nivel = alertLevelLabel(aberto.nivel);
    return `Alerta ${nivel} · reaberto`;
  }
  return formatAlertCount(alertas.length);
}

export function alertLevelLabel(nivel: string): string {
  return ALERT_LEVEL_LABELS[nivel] ?? nivel;
}

export function passo3Summary(avaliacao: Passo3Avaliacao): string {
  const severidade = PASSO3_AXES[0]?.options.find(
    (option) => option.id === avaliacao.eixos.severidade,
  );
  const desfecho = PASSO3_OUTCOME_OPTIONS.find((option) => option.id === avaliacao.desfecho);
  return `avaliação clínica: severidade ${severidade?.label.toLowerCase() ?? ''}, desfecho ${desfecho?.label ?? ''}`;
}

export function interventionDetail(intervention: AthleteIntervention): string {
  const parts: string[] = [];
  if (intervention.alertaFechado) {
    parts.push(`fechou alerta ${alertLevelLabel(intervention.alertaFechado.nivel)}`);
  }
  if (intervention.passo3) parts.push(passo3Summary(intervention.passo3));
  if (parts.length > 0) return parts.join(' · ');
  if (intervention.tipo === 'nao_conseguiu') return 'não consegui contato';
  return INTERVENTION_OUTCOME_SUMMARY[intervention.desfecho];
}

export type InterventionDotTone = 'red' | 'amber' | 'blue' | 'gray';

export function interventionDotTone(intervention: AthleteIntervention): InterventionDotTone {
  const nivel = intervention.alertaFechado?.nivel;
  if (nivel === 'vermelho' || nivel === 'vermelho_urgente') return 'red';
  if (nivel === 'ambar') return 'amber';
  if (nivel === 'azul') return 'blue';
  if (intervention.passo3) return 'amber';
  return 'gray';
}

export function sortInterventions(items: AthleteIntervention[]): AthleteIntervention[] {
  return [...items].sort((a, b) => new Date(b.quando).getTime() - new Date(a.quando).getTime());
}

export interface BaselineBand {
  media: number;
  desvio: number;
  inferior: number;
  superior: number;
  /** Média dos dias abaixo da base, em desvios padrão. */
  z: number;
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sampleDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const average = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/**
 * Banda de ±1 DP dos 21 dias que antecedem a sequência recente (`diasAbaixo`).
 */
export function computeBaselineBand(serie: number[], diasAbaixo: number): BaselineBand | null {
  const baselineEnd = serie.length - Math.max(0, diasAbaixo);
  const baseline = serie.slice(Math.max(0, baselineEnd - BASELINE_WINDOW_DAYS), baselineEnd);
  if (baseline.length < 2) return null;
  const media = mean(baseline);
  const desvio = sampleDeviation(baseline);
  const recent = diasAbaixo > 0 ? serie.slice(baselineEnd) : [];
  const z = desvio > 0 && recent.length > 0 ? (mean(recent) - media) / desvio : 0;
  return {
    media,
    desvio,
    inferior: media - desvio,
    superior: media + desvio,
    z: Math.round(z * 10) / 10,
  };
}

export function formatZ(z: number): string {
  return z.toFixed(1).replace('.', ',').replace('-', '−');
}

export function formatBaselineHighlight(diasAbaixo: number, z: number): string {
  return `${diasAbaixo} dias abaixo da base · z ${formatZ(z)}`;
}

export function checkinComposite(series: AthleteCheckinSeries): number[] {
  const length = Math.max(0, ...series.itens.map((item) => item.valores.length));
  return Array.from({ length }, (_, index) => {
    const values = series.itens
      .map((item) => item.valores[index])
      .filter((value): value is number => value !== undefined);
    return values.length === 0 ? 0 : Math.round(mean(values) * 10) / 10;
  });
}

export function checkinTabLabel(series: AthleteCheckinSeries): string {
  const itens = series.itens.length === 1 ? '1 item' : `${series.itens.length} itens`;
  const progress = `${series.respondidos} de ${series.total}`;
  const base = `${series.nome} · ${itens} · ${progress}`;
  return series.status === 'encerrado' ? `${base} · encerrado` : base;
}

export interface InterventionDraft {
  tipo: IntervencaoTipo;
  quando: Date | null;
  nota: string;
  desfecho: IntervencaoDesfecho | null;
  passo3: {
    eixos: Partial<Passo3Eixos>;
    desfecho: Passo3Desfecho | null;
  };
}

export type InterventionError =
  'quando_invalido' | 'quando_futuro' | 'nota_longa' | 'desfecho_obrigatorio' | 'passo3_incompleto';

export function isPasso3Touched(passo3: InterventionDraft['passo3']): boolean {
  return Object.values(passo3.eixos).some(Boolean) || passo3.desfecho !== null;
}

export function resolvePasso3(passo3: InterventionDraft['passo3']): Passo3Avaliacao | null {
  const { severidade, complexidade, incerteza, naoResposta } = passo3.eixos;
  if (!severidade || !complexidade || !incerteza || !naoResposta || !passo3.desfecho) return null;
  return {
    eixos: { severidade, complexidade, incerteza, naoResposta },
    desfecho: passo3.desfecho,
  };
}

export function validateIntervention(draft: InterventionDraft, now: Date): InterventionError[] {
  const errors: InterventionError[] = [];
  if (!draft.quando || Number.isNaN(draft.quando.getTime())) errors.push('quando_invalido');
  else if (draft.quando.getTime() > now.getTime()) errors.push('quando_futuro');
  if (draft.nota.length > MAX_INTERVENTION_NOTE_LENGTH) errors.push('nota_longa');
  if (!draft.desfecho) errors.push('desfecho_obrigatorio');
  if (isPasso3Touched(draft.passo3) && !resolvePasso3(draft.passo3)) {
    errors.push('passo3_incompleto');
  }
  return errors;
}

export interface DateOption {
  /** yyyy-mm-dd local */
  id: string;
  label: string;
}

function toDateId(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function buildDateOptions(now: Date, days = 14): DateOption[] {
  return Array.from({ length: days }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const label =
      offset === 0
        ? `Hoje, ${formatDayMonth(date)}`
        : offset === 1
          ? `Ontem, ${formatDayMonth(date)}`
          : formatDayMonth(date);
    return { id: toDateId(date), label };
  });
}

export function combineDateAndTime(dateId: string, time: string): Date | null {
  const [year = Number.NaN, month = Number.NaN, day = Number.NaN] = dateId.split('-').map(Number);
  const [hours = Number.NaN, minutes = Number.NaN] = time.split(':').map(Number);
  if ([year, month, day, hours, minutes].some((value) => Number.isNaN(value))) return null;
  return new Date(year, month - 1, day, hours, minutes);
}

export function currentDateId(now: Date): string {
  return toDateId(now);
}

export function currentTime(now: Date): string {
  return formatClock(now);
}
