import type { RosterAthlete } from '@/features/roster/roster.types';

export interface RosterTableLabels {
  person: string;
  group: string;
  since: string;
  view: string;
  remove: string;
  createGroup: string;
}

export interface RosterTableProps {
  athletes: RosterAthlete[];
  categories: string[];
  now: Date;
  selectedIds: string[];
  showClubColumns: boolean;
  labels: RosterTableLabels;
  getAthleteHref: (athleteId: string) => string;
  onToggle: (athleteId: string) => void;
  onToggleAll: () => void;
  onSelectCategory: (athleteId: string, categoria: string) => void;
  onCreateCategory: (athleteId: string, categoria: string) => void;
  onRemove: (athlete: RosterAthlete) => void;
}
