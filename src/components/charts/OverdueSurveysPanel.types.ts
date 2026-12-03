import type { OverdueSurveyAthlete, OverdueSurveysSnapshot } from '@/features/alerts/alerts.types';

export interface OverdueSurveysPanelProps {
  open: boolean;
  data: OverdueSurveysSnapshot | null;
  appConnected: boolean;
  remindedTodayIds: ReadonlySet<string>;
  onOpenChange: (open: boolean) => void;
  onRemind: (athlete: OverdueSurveyAthlete) => void;
  onRemindAll: () => void;
}
