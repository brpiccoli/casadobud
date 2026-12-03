import type {
  GraphCheckinSource,
  GraphCheckinTarget,
  GraphCheckinWindow,
  Serie,
} from '@/features/bud/bud.types';

import { CATEGORIA_LABELS } from './checkins.constants';
import {
  fetchCheckinChartSources,
  fetchCheckinRoster,
  fetchCheckinSerie,
} from './checkins.service';
import type { CheckinChartSource, CheckinSerie } from './checkins.types';
import { addDaysToKey, toDateKey } from './checkins.utils';

export const CHECKIN_COMPOSITE_ID = 'composto';
export const CHECKIN_COMPOSITE_LABEL = 'Composto';

export interface CheckinGraphPort {
  fetchSeries: (source: GraphCheckinSource) => Promise<Serie[]>;
  resolve: (source: GraphCheckinSource) => Promise<GraphCheckinSource>;
}

export function measureLabel(modelo: CheckinChartSource | undefined, medida: string): string {
  if (medida === CHECKIN_COMPOSITE_ID) return CHECKIN_COMPOSITE_LABEL;
  return modelo?.itens.find((item) => item.id === medida)?.label ?? medida;
}

export function windowDays(janela: GraphCheckinWindow): number | null {
  return janela === 'prescricao' ? null : janela;
}

export function windowLabel(janela: GraphCheckinWindow): string {
  if (janela === 'prescricao') return 'Prescrição inteira';
  return `${janela} dias`;
}

async function resolveParticipantIds(alvo: GraphCheckinTarget) {
  const roster = await fetchCheckinRoster();
  if (alvo.tipo === 'atletas') return { roster, ids: alvo.ids };
  return {
    roster,
    ids: roster.filter((item) => item.categoria === alvo.categoria).map((item) => item.id),
  };
}

export async function describeTarget(alvo: GraphCheckinTarget): Promise<string> {
  if (alvo.tipo === 'categoria') return CATEGORIA_LABELS[alvo.categoria];
  const { roster } = await resolveParticipantIds(alvo);
  const names = alvo.ids.map((id) => roster.find((item) => item.id === id)?.nomeCurto ?? 'Atleta');
  if (names.length <= 2) return names.join(' e ');
  return `${names.length} atletas`;
}

/** Completa os nomes (check-in, item e pessoas) para título, eixos e versões. */
export async function resolveCheckinSource(
  source: GraphCheckinSource,
): Promise<GraphCheckinSource> {
  const sources = await fetchCheckinChartSources();
  const modelo = sources.find((item) => item.modeloId === source.modeloId);
  return {
    ...source,
    modeloNome: source.modeloNome || modelo?.nome || '',
    medidaRotulo: source.medidaRotulo || measureLabel(modelo, source.medida),
    alvoRotulo: source.alvoRotulo || (await describeTarget(source.alvo)),
  };
}

function toSerie(source: GraphCheckinSource, response: CheckinSerie, cutoff: string | null): Serie {
  const points = response.pontos.filter((point) => cutoff === null || point.data >= cutoff);
  const first = points[0]?.valor ?? 0;
  const last = points.at(-1)?.valor ?? 0;

  return {
    id: `checkin-${source.modeloId}-${source.medida}`,
    rotulo: source.alvoRotulo,
    categoria: 'elenco_todo',
    pontos: points.map((point) => ({ rotulo: point.rotulo, valor: point.valor })),
    resumo: { valor: last, variacao: Math.round((last - first) * 10) / 10 },
  };
}

export async function fetchCheckinGraphSeries(source: GraphCheckinSource): Promise<Serie[]> {
  const { ids } = await resolveParticipantIds(source.alvo);
  const response = await fetchCheckinSerie({
    modeloId: source.modeloId,
    medida: source.medida,
    participanteIds: ids,
  });
  const days = windowDays(source.janela);
  const cutoff = days === null ? null : addDaysToKey(toDateKey(new Date()), -(days - 1));
  return [toSerie(source, response, cutoff)];
}

export const checkinGraphPort: CheckinGraphPort = {
  fetchSeries: fetchCheckinGraphSeries,
  resolve: resolveCheckinSource,
};

export function defaultCheckinSource(
  modelo: CheckinChartSource,
  alvo: GraphCheckinTarget,
  medida: string = CHECKIN_COMPOSITE_ID,
  janela: GraphCheckinWindow = 'prescricao',
): GraphCheckinSource {
  return {
    modeloId: modelo.modeloId,
    modeloNome: modelo.nome,
    medida,
    medidaRotulo: measureLabel(modelo, medida),
    alvo,
    alvoRotulo: '',
    janela,
  };
}
