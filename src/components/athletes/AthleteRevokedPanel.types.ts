import type { AlertaSeed } from '@/features/alerts/alerts.types';
import type { AthleteIntervention } from '@/features/athletes/athletes.types';
import type { VinculoRevogadoContract } from '@/features/integration';

export interface AthleteRevokedHistoryItem {
  id: string;
  title: string;
  detail: string;
  statusLabel: string;
  tone: 'vermelho' | 'ambar' | 'azul' | 'cinza' | 'neutro';
}

export interface AthleteRevokedPanelProps {
  nome: string;
  categoriaLabel: string;
  vinculo: VinculoRevogadoContract;
  alertas: AlertaSeed[];
  intervencoes: AthleteIntervention[];
  /** Clube: alertas + Passo 3. Instituição: alertas + registros de contato. */
  trilha: 'clube' | 'instituicao';
  pendingLabels?: string[];
  groupBefore?: number;
  groupAfter?: number;
  groupLabel?: string;
}
