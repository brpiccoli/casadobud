import {
  CALCULO_VERSAO_CHECKIN,
  CHECKIN_AZUL_SEQUENCIA,
  CHECKIN_AZUL_Z,
  CHECKIN_BASE_JANELA,
  CHECKIN_BASE_MIN,
  CHECKIN_DP_PISO_COMPOSTO,
} from './scores.constants';
import type { CheckinBaselineResult } from './scores.types';

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sampleStdDev(values: number[], avg: number): number {
  if (values.length < 2) return 0;
  const variance =
    values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/**
 * Linha de base: últimas 21 respostas válidas anteriores (não dias).
 * DP com piso 1,0 no composto. Azul = z ≤ −1,5 em 5 respostas consecutivas.
 */
export function evaluateCheckinComposto(
  anteriores: number[],
  atual: number,
  respostasConsecutivasAnterior: number,
): CheckinBaselineResult {
  const janela = anteriores.slice(-CHECKIN_BASE_JANELA);
  if (janela.length < CHECKIN_BASE_MIN) {
    return {
      suficiente: false,
      media: null,
      dp: null,
      z: null,
      respostasConsecutivasAbaixo: 0,
      geraAzul: false,
      calculoVersao: CALCULO_VERSAO_CHECKIN,
    };
  }

  const media = mean(janela);
  const dpRaw = sampleStdDev(janela, media);
  const dp = Math.max(dpRaw, CHECKIN_DP_PISO_COMPOSTO);
  const z = (atual - media) / dp;
  const abaixo = z <= CHECKIN_AZUL_Z;
  const respostasConsecutivasAbaixo = abaixo ? respostasConsecutivasAnterior + 1 : 0;
  const geraAzul = respostasConsecutivasAbaixo >= CHECKIN_AZUL_SEQUENCIA;

  return {
    suficiente: true,
    media,
    dp,
    z,
    respostasConsecutivasAbaixo,
    geraAzul,
    calculoVersao: CALCULO_VERSAO_CHECKIN,
  };
}

export function motivoAzulTexto(z: number, sequencia: number, mediaBase: number): string {
  const zLabel = z.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  });
  const mediaLabel = mediaBase.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `Bem-estar abaixo da base: z ${zLabel} em ${sequencia} respostas seguidas · média da base ${mediaLabel}`;
}
