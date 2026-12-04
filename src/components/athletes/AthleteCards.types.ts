import type {
  AthleteBaseline,
  AthleteCheckinSeries,
  AthleteIntervention,
  AthletePrescricao,
  AthleteRadarPoint,
  AthleteTimelinePoint,
} from '@/features/athletes/athletes.types';

export interface AthleteCardMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
}

export interface AthleteCardMenuProps {
  cardTitle: string;
  caption?: string;
  items: AthleteCardMenuItem[];
}

export interface AthleteTimelineCardProps {
  points: AthleteTimelinePoint[];
  menuItems: AthleteCardMenuItem[];
}

export interface AthleteRadarCardProps {
  radar: AthleteRadarPoint[];
  menuItems: AthleteCardMenuItem[];
}

export interface AthleteBaselineChartProps {
  baseline: AthleteBaseline;
}

export interface AthleteCheckinSeriesChartProps {
  series: AthleteCheckinSeries;
}

export interface AthleteCheckinsCardProps {
  baseline: AthleteBaseline;
  prescricao: AthletePrescricao | null;
  checkins: AthleteCheckinSeries[];
  onOpenCharts: () => void;
  onPrescribe: () => void;
}

export interface AthleteInterventionsCardProps {
  intervencoes: AthleteIntervention[];
  alertasAbertos?: Array<{
    id: string;
    nivel: string;
    origemLabel: string;
    reaberturaN?: number;
    slaLabel?: string;
  }>;
  now: Date;
  onRegistrarIntervencao?: () => void;
}
