import { Ellipsis } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  formatCheckin,
  formatLastUse,
  formatSince,
  formatSmhatWindow,
} from '@/features/roster/roster.utils';
import type { AthleteViewLocationState } from '@/pages/athletes/AthleteView.types';
import { cn } from '@/lib/utils';

import { RosterCategoryPicker } from './RosterCategoryPicker';
import {
  rosterGridVariants,
  rosterRowVariants,
  rosterTableStyles as styles,
  rosterWindowDotVariants,
  rosterWindowLabelVariants,
} from './RosterTable.styles';
import type { RosterTableProps } from './RosterTable.types';

const ATHLETE_LINK_STATE: AthleteViewLocationState = { origem: 'elenco' };

export function RosterTable({
  athletes,
  categories,
  now,
  selectedIds,
  showClubColumns,
  labels,
  getAthleteHref,
  onToggle,
  onToggleAll,
  onSelectCategory,
  onCreateCategory,
  onRemove,
}: RosterTableProps) {
  const columns = showClubColumns ? 'club' : 'base';
  const selected = new Set(selectedIds);
  const selectedCount = athletes.filter((athlete) => selected.has(athlete.id)).length;
  const allState =
    selectedCount === 0 ? false : selectedCount === athletes.length ? true : 'indeterminate';

  return (
    <div className={styles.card}>
      <div className={styles.scroll}>
        <div role="table" aria-label={labels.person}>
          <div role="row" className={cn(styles.headRow, rosterGridVariants({ columns }))}>
            <div role="columnheader" className={styles.cell}>
              <Checkbox
                checked={allState}
                onCheckedChange={onToggleAll}
                aria-label={`Selecionar todos (${athletes.length})`}
                className={styles.checkbox}
              />
            </div>
            <span role="columnheader" className={styles.headCell}>
              {labels.person}
            </span>
            <span role="columnheader" className={styles.headCell}>
              {labels.group}
            </span>
            <span role="columnheader" className={styles.headCell}>
              {labels.since}
            </span>
            <span role="columnheader" className={styles.headCell}>
              Último uso
            </span>
            {showClubColumns ? (
              <>
                <span role="columnheader" className={styles.headCell}>
                  Janela SMHAT2
                </span>
                <span role="columnheader" className={styles.headCell}>
                  Check-in
                </span>
              </>
            ) : null}
            <span role="columnheader" className={styles.headCell}>
              <span className="sr-only">Ações</span>
            </span>
          </div>

          {athletes.map((athlete) => {
            const isSelected = selected.has(athlete.id);
            const janela = formatSmhatWindow(athlete.janela);
            const checkin = formatCheckin(athlete.checkin);

            return (
              <div
                key={athlete.id}
                role="row"
                aria-selected={isSelected}
                className={cn(
                  rosterRowVariants({ selected: isSelected }),
                  rosterGridVariants({ columns }),
                )}
              >
                <div role="cell" className={styles.cell}>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggle(athlete.id)}
                    aria-label={`Selecionar ${athlete.nome}`}
                    className={styles.checkbox}
                  />
                </div>
                <div role="cell" className={styles.person}>
                  <span className={styles.avatar} aria-hidden>
                    {athlete.iniciais}
                  </span>
                  <Link
                    to={getAthleteHref(athlete.id)}
                    state={ATHLETE_LINK_STATE}
                    className={styles.personLink}
                  >
                    {athlete.nome}
                  </Link>
                </div>
                <div role="cell" className={styles.cell}>
                  <RosterCategoryPicker
                    value={athlete.categoria}
                    options={categories}
                    variant="cell"
                    ariaLabel={`${labels.group} de ${athlete.nome}`}
                    creatableLabel={labels.createGroup}
                    onSelect={(categoria) => onSelectCategory(athlete.id, categoria)}
                    onCreate={(categoria) => onCreateCategory(athlete.id, categoria)}
                  />
                </div>
                <div role="cell" className={styles.cell}>
                  {formatSince(athlete.desde)}
                </div>
                <div role="cell" className={styles.cell}>
                  {formatLastUse(athlete.ultimoUso, now)}
                </div>
                {showClubColumns ? (
                  <>
                    <div role="cell" className={styles.windowCell}>
                      {janela.state ? (
                        <span
                          className={rosterWindowDotVariants({ state: janela.state })}
                          aria-hidden
                        />
                      ) : null}
                      <span
                        className={rosterWindowLabelVariants({ state: janela.state ?? 'nenhuma' })}
                      >
                        {janela.label}
                      </span>
                    </div>
                    <div
                      role="cell"
                      className={cn(styles.cell, athlete.checkin ? null : styles.cellMuted)}
                    >
                      {checkin}
                    </div>
                  </>
                ) : null}
                <div role="cell" className={styles.cellActions}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="quiet"
                        size="icon-xs"
                        className={styles.actionTrigger}
                        aria-label={`Opções de ${athlete.nome}`}
                      >
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className={styles.menu}>
                      <DropdownMenuItem asChild className={styles.menuItem}>
                        <Link to={getAthleteHref(athlete.id)} state={ATHLETE_LINK_STATE}>
                          {labels.view}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        className={styles.menuItem}
                        onSelect={() => onRemove(athlete)}
                      >
                        {labels.remove}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
