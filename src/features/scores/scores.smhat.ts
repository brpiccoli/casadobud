import {
  CALCULO_VERSAO_SMHAT2,
  SMHAT_CORTES,
  type SmhatInstrumento,
} from './scores.constants';
import type { SmhatEscoreResult } from './scores.types';

/** ASSQ SDS · Bender 2018 (§1.2). Índices = itens 1,3,4,5,6 na ordem canônica. */
export const ASSQ_OPTION_POINTS: ReadonlyArray<ReadonlyArray<number>> = [
  [4, 3, 2, 1, 0], // horas dormidas
  [0, 1, 2, 3, 4], // satisfação
  [0, 1, 2, 3], // latência
  [0, 1, 2, 3], // continuidade
  [0, 1, 2, 3], // remédio
];

export function bandaSmhat(instrumento: SmhatInstrumento, escore: number): string {
  switch (instrumento) {
    case 'gad7':
      if (escore <= 4) return 'minima';
      if (escore <= 9) return 'leve';
      if (escore <= 14) return 'moderada';
      return 'severa';
    case 'phq9':
      if (escore <= 4) return 'minima';
      if (escore <= 9) return 'leve';
      if (escore <= 14) return 'moderada';
      if (escore <= 19) return 'moderadamente_severa';
      return 'severa';
    case 'assq':
      if (escore <= 4) return 'nenhum';
      if (escore <= 7) return 'leve';
      if (escore <= 10) return 'moderado';
      return 'severo';
    case 'edeqs':
      return escore >= 15 ? 'acima_do_corte' : 'abaixo_do_corte';
    case 'audit':
      if (escore <= 7) return 'baixo_risco';
      if (escore <= 14) return 'uso_de_risco';
      return 'provavel_dependencia';
    case 'pcptsd5':
      return escore >= 3 ? 'acima_do_corte' : 'abaixo_do_corte';
    case 'cageaid':
      return escore >= 2 ? 'acima_do_corte' : 'abaixo_do_corte';
    default:
      return 'desconhecida';
  }
}

export function scoreAssq(optionIndexes: number[]): number {
  return optionIndexes.reduce((sum, optionIndex, itemIndex) => {
    const points = ASSQ_OPTION_POINTS[itemIndex]?.[optionIndex];
    return sum + (points ?? 0);
  }, 0);
}

export function scoreSum(valores: number[]): number {
  return valores.reduce((sum, value) => sum + value, 0);
}

/**
 * EDE-QS: itens 1–10 (0–3 dias); item 10 só conta se item 9 > 0 (senão 0);
 * itens 11–12 grau 0–3.
 */
export function scoreEdeqs(itens: number[]): number {
  const scored = [...itens];
  if ((scored[8] ?? 0) === 0) {
    scored[9] = 0;
  }
  return scoreSum(scored.slice(0, 12));
}

export function buildSmhatEscore(
  instrumento: SmhatInstrumento,
  escore: number | null,
): SmhatEscoreResult {
  const corte = SMHAT_CORTES[instrumento];
  if (escore === null) {
    return {
      instrumento,
      escore: null,
      banda: null,
      flagPositivo: null,
      corte,
      calculoVersao: CALCULO_VERSAO_SMHAT2,
    };
  }

  return {
    instrumento,
    escore,
    banda: bandaSmhat(instrumento, escore),
    flagPositivo: escore >= corte,
    corte,
    calculoVersao: CALCULO_VERSAO_SMHAT2,
  };
}

/** Copy leiga do motivo âmbar (fila / popover). */
export function motivoInstrumentoTexto(
  instrumento: SmhatInstrumento,
  escore: number,
  banda: string,
  corte: number,
): string {
  const labels: Record<SmhatInstrumento, string> = {
    gad7: 'GAD-7',
    phq9: 'PHQ-9',
    assq: 'ASSQ',
    edeqs: 'EDE-QS',
    audit: 'AUDIT',
    pcptsd5: 'PC-PTSD-5',
    cageaid: 'CAGE-AID',
  };
  return `${labels[instrumento]} ${escore} · ${banda.replaceAll('_', ' ')} · corte ${corte}`;
}
