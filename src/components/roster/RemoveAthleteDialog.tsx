import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { buildRemoveAthleteCopy } from '@/features/roster/roster.utils';

import { removeAthleteDialogStyles as styles } from './RemoveAthleteDialog.styles';
import type { RemoveAthleteDialogProps } from './RemoveAthleteDialog.types';

export function RemoveAthleteDialog({
  open,
  athleteName,
  listNoun,
  institutionLabel,
  isRemoving,
  onOpenChange,
  onConfirm,
}: RemoveAthleteDialogProps) {
  const copy = athleteName
    ? buildRemoveAthleteCopy(athleteName, { listNoun, institutionLabel })
    : null;

  return (
    <Dialog open={open && copy !== null} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className={styles.content}>
        {copy ? (
          <>
            <div className={styles.header}>
              <DialogTitle className={styles.title}>{copy.title}</DialogTitle>
              <DialogClose className={styles.close} aria-label="Fechar">
                <X aria-hidden />
              </DialogClose>
            </div>
            <DialogDescription className={styles.body}>{copy.body}</DialogDescription>
            <div className={styles.footer}>
              <Button
                type="button"
                variant="ghost"
                disabled={isRemoving}
                onClick={() => onOpenChange(false)}
              >
                {copy.cancel}
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={isRemoving}
                onClick={onConfirm}
              >
                {copy.confirm}
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
