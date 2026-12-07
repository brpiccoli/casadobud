import { RefreshCw, Sparkles } from 'lucide-react';

import { Resumo } from '@/components/resumo';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatClock, formatDayMonth } from '@/features/athletes/athletes.utils';

import { athleteResumoPanelStyles as styles } from './AthleteResumoPanel.styles';
import type { AthleteResumoPanelProps } from './AthleteResumoPanel.types';

export function AthleteResumoPanel({
  versions,
  activeId,
  isGenerating,
  onGenerate,
  onSelectVersion,
}: AthleteResumoPanelProps) {
  const active = versions.find((item) => item.id === activeId) ?? versions[0] ?? null;
  if (!active) return null;

  const older = versions.filter((item) => item.id !== active.id);

  return (
    <Resumo
      spec={active.spec}
      headerAction={
        <Button
          variant="ghost"
          size="sm"
          className={styles.generateBtn}
          disabled={isGenerating}
          onClick={onGenerate}
        >
          <RefreshCw aria-hidden />
          Gerar novo
        </Button>
      }
      footerAction={
        older.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className={styles.historyBtn}>
                Ver anteriores ({older.length})
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={styles.historyMenu}>
              {older.map((item) => {
                const when = new Date(item.createdAt);
                return (
                  <DropdownMenuItem
                    key={item.id}
                    className={styles.historyItem}
                    onSelect={() => onSelectVersion(item.id)}
                  >
                    <span>Versão {item.version}</span>
                    <span className={styles.historyMeta}>
                      {item.authorName} · {formatDayMonth(when)} · {formatClock(when)}
                    </span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null
      }
    />
  );
}

export function AthleteResumoHeaderButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button variant="ghost" className={styles.generateBtn} disabled={disabled} onClick={onClick}>
      <Sparkles aria-hidden />
      Resumo do Bud
    </Button>
  );
}
