import type { AlertaSeed } from '@/features/alerts/alerts.types';
import type { AthleteIntervention } from '@/features/athletes/athletes.types';
import { alertLevelLabel } from '@/features/athletes/athletes.utils';
import {
  formatVinculoRevogadoDate,
  type VinculoRevogadoContract,
} from '@/features/integration';

import type { AthleteRevokedHistoryItem } from './AthleteRevokedPanel.types';

function alertTone(nivel: AlertaSeed['nivel']): AthleteRevokedHistoryItem['tone'] {
  if (nivel === 'vermelho' || nivel === 'vermelho_urgente') return 'vermelho';
  if (nivel === 'ambar') return 'ambar';
  if (nivel === 'azul') return 'azul';
  return 'cinza';
}

export function buildRevokedHistoryItems(
  alertas: AlertaSeed[],
  intervencoes: AthleteIntervention[],
  trilha: 'clube' | 'instituicao',
): AthleteRevokedHistoryItem[] {
  const fromAlerts = alertas.map((alerta) => ({
    id: `alerta-${alerta.id}`,
    title: alerta.origemLabel,
    detail: `${alertLevelLabel(alerta.nivel)} · ${alerta.slaLabel}`,
    statusLabel: alerta.aberto ? 'Aberto' : 'Encerrado',
    tone: alertTone(alerta.nivel),
  }));

  const fromInterventions = intervencoes
    .filter((item) => (trilha === 'clube' ? item.passo3 !== null : true))
    .map((item) => ({
      id: `int-${item.id}`,
      title:
        trilha === 'clube' && item.passo3
          ? 'Ficha do Passo 3 · avaliação clínica'
          : 'Registro de contato',
      detail: item.nota
        ? item.nota.slice(0, 140)
        : item.alertaFechado
          ? `Alerta ${alertLevelLabel(item.alertaFechado.nivel)} encerrado`
          : 'Sem nota',
      statusLabel: trilha === 'clube' && item.passo3 ? 'Salva' : 'Encerrado',
      tone: 'neutro' as const,
    }));

  return [...fromAlerts, ...fromInterventions];
}

export function buildRevokedBannerDetail(
  nome: string,
  vinculo: VinculoRevogadoContract,
  trilha: 'clube' | 'instituicao',
): string {
  const apagar = vinculo.apagarColetaEm
    ? formatVinculoRevogadoDate(vinculo.apagarColetaEm)
    : null;
  const origem =
    vinculo.motivoFim === 'casadobud'
      ? `${nome} foi removido pela casadobud`
      : vinculo.motivoFim === 'instituicao_desvinculou'
        ? `${nome} foi desvinculado pela instituição`
        : `${nome} saiu pelo app`;

  if (trilha === 'clube') {
    return `${origem}. Janelas SMHAT2, check-ins e radar saíram da casadobud na hora${
      apagar ? ` e serão apagados em ${apagar}` : ''
    }. Alertas e fichas do Passo 3 ficam como seu registro clínico por 5 anos.`;
  }

  return `${origem}. Uso do Bud e Pesquisas de saúde saíram da casadobud na hora${
    apagar ? ` e serão apagados em ${apagar}` : ''
  }. Alertas e registros de contato ficam como seu registro clínico por 5 anos.`;
}
