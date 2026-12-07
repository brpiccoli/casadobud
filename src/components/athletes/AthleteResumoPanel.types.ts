import type { AthleteResumoVersion } from '@/features/athletes/athletes.service';

export interface AthleteResumoPanelProps {
  versions: AthleteResumoVersion[];
  activeId: string | null;
  isGenerating: boolean;
  onGenerate: () => void;
  onSelectVersion: (id: string) => void;
}
