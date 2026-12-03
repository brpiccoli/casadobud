import { HOOPER_MODELO_ID } from '@/features/checkins/checkins.constants';
import type { InstituicaoTipo } from '@/features/vocabulary/vocabulary.types';
import { translateTerm, vocabularyForTipo } from '@/features/vocabulary/vocabulary.utils';

import {
  AXIS_LABEL_MAX_LENGTH,
  AXIS_TYPES,
  GROUPING_AXIS_LABELS,
  METRIC_DEFINITIONS,
} from './bud.constants';
import type { BudToolError, GraphAxis, GraphSpec, GraphType } from './bud.types';

export interface AxisVocabulary {
  participante: string;
  grupo: string;
}

type AxisSpec = Pick<GraphSpec, 'tipo' | 'metrica' | 'agrupamento' | 'fonte' | 'checkin'>;

export const AXIS_REQUIRED_MESSAGE =
  'Todo gráfico de linha, barras ou área precisa dos nomes dos eixos. Diga o que fica na horizontal e o que fica na vertical.';

export function axisVocabularyFor(tipo: InstituicaoTipo): AxisVocabulary {
  const vocabulary = vocabularyForTipo(tipo);
  return {
    participante: translateTerm(vocabulary, 'participante', { maiuscula: true }),
    grupo: translateTerm(vocabulary, 'grupo', { maiuscula: true }),
  };
}

export function needsAxes(tipo: GraphType): boolean {
  return AXIS_TYPES.includes(tipo);
}

export function isCheckinSource(spec: Pick<GraphSpec, 'fonte'>): boolean {
  return spec.fonte === 'checkin_prescrito';
}

function checkinScaleLabel(spec: AxisSpec): string {
  const { checkin } = spec;
  if (!checkin) return '';
  if (checkin.medida === 'composto' && checkin.modeloId === HOOPER_MODELO_ID) return '5–35';
  return '1–7';
}

export function defaultAxisLabels(spec: AxisSpec, vocabulary: AxisVocabulary) {
  if (isCheckinSource(spec) && spec.checkin) {
    return {
      x: spec.checkin.janela === 'prescricao' ? 'Dia da prescrição' : 'Dia',
      y: `${spec.checkin.medidaRotulo} (${checkinScaleLabel(spec)})`,
    };
  }

  const x =
    spec.agrupamento === 'atleta'
      ? vocabulary.participante
      : spec.agrupamento === 'grupo'
        ? vocabulary.grupo
        : GROUPING_AXIS_LABELS[spec.agrupamento];

  return { x, y: METRIC_DEFINITIONS[spec.metrica]?.axisLabel ?? '' };
}

function isBlank(axis: GraphAxis | undefined): boolean {
  return !axis || axis.rotulo.trim().length === 0;
}

/** `montar_grafico` preenche o que faltar a partir da métrica, da unidade e do agrupamento. */
export function withDefaultAxes<T extends AxisSpec & Pick<GraphSpec, 'eixo_x' | 'eixo_y'>>(
  spec: T,
  vocabulary: AxisVocabulary,
): T {
  if (!needsAxes(spec.tipo)) return spec;
  const defaults = defaultAxisLabels(spec, vocabulary);
  return {
    ...spec,
    eixo_x: isBlank(spec.eixo_x) ? { rotulo: defaults.x } : spec.eixo_x,
    eixo_y: isBlank(spec.eixo_y) ? { rotulo: defaults.y } : spec.eixo_y,
  };
}

/**
 * Num ajuste, o rótulo que ainda era o automático acompanha a nova métrica ou o novo
 * agrupamento. O rótulo que a pessoa escreveu fica como está.
 */
export function followAxisChanges(
  previous: GraphSpec,
  next: GraphSpec,
  patch: Pick<Partial<GraphSpec>, 'eixo_x' | 'eixo_y'>,
  vocabulary: AxisVocabulary,
): GraphSpec {
  if (!needsAxes(next.tipo)) return next;
  const before = defaultAxisLabels(previous, vocabulary);
  const after = defaultAxisLabels(next, vocabulary);
  const follow = (current: GraphAxis | undefined, was: string, now: string) =>
    isBlank(current) || current?.rotulo === was ? { rotulo: now } : current;

  return {
    ...next,
    eixo_x: patch.eixo_x ?? follow(previous.eixo_x, before.x, after.x),
    eixo_y: patch.eixo_y ?? follow(previous.eixo_y, before.y, after.y),
  };
}

export function validateAxes(spec: GraphSpec): { ok: true; spec: GraphSpec } | BudToolError {
  if (!needsAxes(spec.tipo)) return { ok: true, spec };
  if (isBlank(spec.eixo_x) || isBlank(spec.eixo_y)) {
    return { ok: false, erro: 'spec_invalido', mensagem: AXIS_REQUIRED_MESSAGE };
  }

  const eixoX = { rotulo: spec.eixo_x?.rotulo.trim() ?? '' };
  const eixoY = { rotulo: spec.eixo_y?.rotulo.trim() ?? '' };
  if (eixoX.rotulo.length > AXIS_LABEL_MAX_LENGTH || eixoY.rotulo.length > AXIS_LABEL_MAX_LENGTH) {
    return {
      ok: false,
      erro: 'spec_invalido',
      mensagem: `O nome do eixo pode ter até ${AXIS_LABEL_MAX_LENGTH} letras.`,
    };
  }

  return { ok: true, spec: { ...spec, eixo_x: eixoX, eixo_y: eixoY } };
}

export function validateCheckinSource(spec: GraphSpec): BudToolError | null {
  if (!isCheckinSource(spec)) return null;
  const { checkin } = spec;
  if (!checkin || !checkin.modeloId || !checkin.medida) {
    return {
      ok: false,
      erro: 'spec_invalido',
      mensagem: 'Escolha o check-in e o que mostrar (o composto ou um item).',
    };
  }
  if (!needsAxes(spec.tipo)) {
    return {
      ok: false,
      erro: 'spec_invalido',
      mensagem: 'A evolução do check-in fica em linha, barras ou área.',
    };
  }
  const empty =
    checkin.alvo.tipo === 'atletas' ? checkin.alvo.ids.length === 0 : !checkin.alvo.categoria;
  if (empty) {
    return {
      ok: false,
      erro: 'spec_invalido',
      mensagem: 'Escolha para quem é o gráfico: um atleta, vários ou uma categoria.',
    };
  }
  return null;
}
