import { Bell } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { COMPANION_UNAVAILABLE_HINT } from '@/features/integration';

import { overdueSurveysPanelStyles as styles } from './OverdueSurveysPanel.styles';
import type { OverdueSurveysPanelProps } from './OverdueSurveysPanel.types';

export function OverdueSurveysPanel({
  open,
  data,
  appConnected,
  remindedTodayIds,
  onOpenChange,
  onRemind,
  onRemindAll,
}: OverdueSurveysPanelProps) {
  if (!data) return null;

  const remindAllDisabled =
    !appConnected || data.athletes.every((athlete) => remindedTodayIds.has(athlete.participanteId));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className={styles.content} showCloseButton>
        <SheetHeader className={styles.header}>
          <div className={styles.titleBlock}>
            <SheetTitle className={styles.title}>{data.title}</SheetTitle>
            <SheetDescription className={styles.subtitle}>{data.subtitle}</SheetDescription>
          </div>
        </SheetHeader>

        <ul className={styles.list}>
          {data.athletes.map((athlete) => {
            const sentToday = remindedTodayIds.has(athlete.participanteId);
            const disabled = !appConnected || sentToday;
            return (
              <li key={athlete.id} className={styles.row}>
                <span className={styles.avatar} aria-hidden>
                  {athlete.iniciais}
                </span>
                <div className={styles.athleteBlock}>
                  <p className={styles.athleteName}>{athlete.nome}</p>
                  <p className={styles.athleteMeta}>
                    {athlete.categoria} · {athlete.atrasoLabel}
                  </p>
                </div>
                <div className={styles.remindWrap}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    title={!appConnected ? COMPANION_UNAVAILABLE_HINT : undefined}
                    onClick={() => onRemind(athlete)}
                  >
                    Lembrar
                  </Button>
                  {appConnected && sentToday ? (
                    <p className={styles.sentToday}>enviado hoje</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>

        <div className={styles.footer}>
          <p className={styles.footerHint}>
            {appConnected
              ? 'Lembrete no app, 1 por dia por atleta'
              : COMPANION_UNAVAILABLE_HINT}
          </p>
          <Button
            type="button"
            className={styles.remindAll}
            disabled={remindAllDisabled}
            title={!appConnected ? COMPANION_UNAVAILABLE_HINT : undefined}
            onClick={onRemindAll}
          >
            <Bell aria-hidden />
            Lembrar todos no app
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
