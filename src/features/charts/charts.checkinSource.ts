import type { ParticipanteSeed } from '@/features/alerts/alerts.types';
import type {
  BudMetric,
  GraphCheckinSource,
  GraphCheckinTarget,
  GraphCheckinWindow,
  GraphSpec,
  GraphSpecPatch,
} from '@/features/bud/bud.types';
import { needsAxes } from '@/features/bud/graphSpec.axes';
import {
  CHECKIN_COMPOSITE_ID,
  defaultCheckinSource,
  measureLabel,
} from '@/features/checkins/checkins.graph';
import type { CheckinCategoria, CheckinChartSource } from '@/features/checkins/checkins.types';

export const CHECKIN_WINDOW_OPTIONS: { value: GraphCheckinWindow; label: string }[] = [
  { value: 'prescricao', label: 'Prescrição inteira' },
  { value: 7, label: '7 dias' },
  { value: 30, label: '30 dias' },
];

export const CHECKIN_PRESETS = [
  { id: 'atleta', label: 'por atleta' },
  { id: 'grupo', label: 'por grupo' },
] as const;

export type CheckinPresetId = (typeof CHECKIN_PRESETS)[number]['id'];

export function isCheckinSpec(
  spec: GraphSpec,
): spec is GraphSpec & { checkin: GraphCheckinSource } {
  return spec.fonte === 'checkin_prescrito' && spec.checkin !== undefined;
}

export function checkinSourceMeta(modelo: CheckinChartSource): string {
  const itens = `${modelo.itens.length} ${modelo.itens.length === 1 ? 'item' : 'itens'}`;
  return modelo.tipo === 'padrao' ? `padrão · ${itens}` : `${itens} · criado por você`;
}

export function checkinAlternative(
  sources: CheckinChartSource[],
  current: string,
): CheckinChartSource | undefined {
  const standard = sources.find((item) => item.tipo === 'padrao' && item.modeloId !== current);
  if (standard) return standard;
  return sources.find((item) => item.modeloId !== current);
}

export function metricSourcePatch(metrica: BudMetric): GraphSpecPatch {
  return { fonte: 'metrica', metrica, checkin: undefined };
}

export function checkinSourcePatch(
  spec: GraphSpec,
  sources: CheckinChartSource[],
  roster: ParticipanteSeed[],
): GraphSpecPatch | null {
  const modelo = sources.find((item) => item.tipo === 'personalizado') ?? sources[0];
  const first = roster[0];
  if (!modelo || !first) return null;

  const patch: GraphSpecPatch = {
    fonte: 'checkin_prescrito',
    checkin: defaultCheckinSource(modelo, { tipo: 'atletas', ids: [first.id] }),
  };
  if (!needsAxes(spec.tipo)) patch.tipo = 'linha';
  return patch;
}

function withCheckin(spec: GraphSpec, next: Partial<GraphCheckinSource>): GraphSpecPatch | null {
  if (!isCheckinSpec(spec)) return null;
  return { checkin: { ...spec.checkin, ...next } };
}

export function checkinModelPatch(
  spec: GraphSpec,
  modelo: CheckinChartSource,
): GraphSpecPatch | null {
  if (!isCheckinSpec(spec)) return null;
  return {
    checkin: {
      ...defaultCheckinSource(modelo, spec.checkin.alvo, CHECKIN_COMPOSITE_ID, spec.checkin.janela),
      alvoRotulo: spec.checkin.alvoRotulo,
    },
  };
}

export function checkinMeasurePatch(
  spec: GraphSpec,
  modelo: CheckinChartSource | undefined,
  medida: string,
): GraphSpecPatch | null {
  return withCheckin(spec, { medida, medidaRotulo: measureLabel(modelo, medida) });
}

export function checkinWindowPatch(
  spec: GraphSpec,
  janela: GraphCheckinWindow,
): GraphSpecPatch | null {
  return withCheckin(spec, { janela });
}

function targetPatch(spec: GraphSpec, alvo: GraphCheckinTarget): GraphSpecPatch | null {
  return withCheckin(spec, { alvo, alvoRotulo: '' });
}

export function checkinCategoryPatch(
  spec: GraphSpec,
  categoria: CheckinCategoria,
): GraphSpecPatch | null {
  return targetPatch(spec, { tipo: 'categoria', categoria });
}

export function checkinAthletesPatch(spec: GraphSpec, ids: string[]): GraphSpecPatch | null {
  if (ids.length === 0) return null;
  return targetPatch(spec, { tipo: 'atletas', ids });
}

export function toggleCheckinAthlete(spec: GraphSpec, id: string): string[] | null {
  if (!isCheckinSpec(spec)) return null;
  const current = spec.checkin.alvo.tipo === 'atletas' ? spec.checkin.alvo.ids : [];
  if (!current.includes(id)) return [...current, id];
  if (current.length === 1) return null;
  return current.filter((item) => item !== id);
}

export function checkinPresetOf(spec: GraphSpec): CheckinPresetId | null {
  if (!isCheckinSpec(spec)) return null;
  return spec.checkin.alvo.tipo === 'categoria' ? 'grupo' : 'atleta';
}

export function checkinPresetPatch(
  spec: GraphSpec,
  roster: ParticipanteSeed[],
  preset: CheckinPresetId,
): GraphSpecPatch | null {
  if (!isCheckinSpec(spec)) return null;
  const { alvo } = spec.checkin;

  if (preset === 'grupo') {
    if (alvo.tipo === 'categoria') return null;
    const athlete = roster.find((item) => item.id === alvo.ids[0]) ?? roster[0];
    if (!athlete) return null;
    return checkinCategoryPatch(spec, athlete.categoria);
  }

  if (alvo.tipo === 'atletas') return null;
  const first = roster.find((item) => item.categoria === alvo.categoria) ?? roster[0];
  if (!first) return null;
  return checkinAthletesPatch(spec, [first.id]);
}

export function checkinChartFooter(spec: GraphSpec): string | null {
  if (!isCheckinSpec(spec)) return null;
  const answers = spec.series?.[0]?.pontos.length ?? 0;
  const label = answers === 1 ? 'resposta' : 'respostas';
  return `${answers} ${label} · ${spec.checkin.medidaRotulo || 'Composto'}`;
}
