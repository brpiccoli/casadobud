import { useMemo, useState } from 'react';
import { Link2, Mail, Search } from 'lucide-react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { RemoveAthleteDialog } from '@/components/roster/RemoveAthleteDialog';
import { RosterActionBar } from '@/components/roster/RosterActionBar';
import { RosterTable } from '@/components/roster/RosterTable';
import { SendSmhatDialog } from '@/components/roster/SendSmhatDialog';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { athletePath, participantPath } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { buildInviteUrl } from '@/features/profile/profile.utils';
import { ROSTER_COPY } from '@/features/roster/roster.constants';
import type {
  RosterAthlete,
  RosterFilterId,
  SendSmhatInput,
  SmhatRecipientScope,
} from '@/features/roster/roster.types';
import {
  buildFilterChips,
  categoryFromFilterId,
  filterRoster,
  rosterTitle,
} from '@/features/roster/roster.utils';
import { useCurrentStaff } from '@/hooks/useCurrentStaff';
import {
  useRevogarVinculoMutation,
  useRosterQuery,
  useSendSmhatMutation,
  useSetRosterCategoryMutation,
} from '@/hooks/useRoster';

import { rosterPageStyles as styles } from './Roster.styles';

const LOADING_ROWS = 6;

export function Roster() {
  const { trilha, papel, t } = useVocabulary();
  const peopleLabel = (count: number) => `${count} ${t('participante', { plural: count !== 1 })}`;
  const { displayName } = useCurrentStaff();
  const { data, isPending, isError, refetch } = useRosterQuery();
  const setCategory = useSetRosterCategoryMutation();
  const revogarVinculo = useRevogarVinculoMutation();
  const sendSmhat = useSendSmhatMutation();

  const [now] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RosterFilterId>('todas');
  const [selection, setSelection] = useState<string[]>([]);
  const [smhatOpen, setSmhatOpen] = useState(false);
  const [athleteToRemove, setAthleteToRemove] = useState<RosterAthlete | null>(null);

  const copy = ROSTER_COPY[trilha];
  const isClub = trilha === 'clube';
  const canSendSmhat = isClub && papel === 'psicologo';
  const listNoun = isClub ? 'elenco' : 'lista';
  const title = rosterTitle(trilha, t);
  const athletes = useMemo(() => data?.athletes ?? [], [data]);
  const categories = useMemo(() => data?.categorias ?? [], [data]);

  const selectedIds = useMemo(() => {
    const present = new Set(athletes.map((athlete) => athlete.id));
    return selection.filter((id) => present.has(id));
  }, [athletes, selection]);

  const chips = useMemo(
    () => buildFilterChips(athletes, now, { todasLabel: copy.allFilter, includeClubChips: isClub }),
    [athletes, now, copy.allFilter, isClub],
  );
  const visible = useMemo(
    () => filterRoster(athletes, filter, query, now),
    [athletes, filter, query, now],
  );

  const activeCategory = categoryFromFilterId(filter);
  const initialScope: SmhatRecipientScope =
    selectedIds.length > 0
      ? { tipo: 'selecionados' }
      : activeCategory
        ? { tipo: 'categoria', categoria: activeCategory }
        : { tipo: 'todos' };

  const getAthleteHref = (athleteId: string) =>
    trilha === 'clube' ? athletePath(athleteId) : participantPath(athleteId);

  const toggleOne = (athleteId: string) => {
    setSelection((current) =>
      current.includes(athleteId)
        ? current.filter((id) => id !== athleteId)
        : [...current, athleteId],
    );
  };

  const toggleAllVisible = () => {
    const visibleIds = visible.map((athlete) => athlete.id);
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));
    setSelection((current) =>
      allSelected
        ? current.filter((id) => !visibleIds.includes(id))
        : [...new Set([...current, ...visibleIds])],
    );
  };

  const clearFilters = () => {
    setQuery('');
    setFilter('todas');
  };

  const applyCategory = (athleteIds: string[], categoria: string, nova = false) => {
    setCategory.mutate(
      { athleteIds, categoria, nova },
      {
        onSuccess: (resolved) => {
          if (athleteIds.length > 1) {
            toast.success(`${resolved} definida para ${peopleLabel(athleteIds.length)}`);
            return;
          }
          if (nova) toast.success(`${resolved} criada`);
        },
        onError: () => toast.error('Não consegui salvar a categoria. Tente de novo.'),
      },
    );
  };

  const handleRemoveRequest = (athlete: RosterAthlete) => {
    setAthleteToRemove(athlete);
  };

  const handleRemoveConfirm = () => {
    if (!athleteToRemove) return;
    const athlete = athleteToRemove;
    revogarVinculo.mutate(athlete.id, {
      onSuccess: () => {
        setAthleteToRemove(null);
        setSelection((current) => current.filter((id) => id !== athlete.id));
        toast.success(`${athlete.nome} saiu da lista`);
      },
      onError: () => toast.error('Não deu para remover agora. Tente de novo.'),
    });
  };

  const handleSendSmhat = (input: SendSmhatInput) => {
    sendSmhat.mutate(input, {
      onSuccess: ({ enviados }) => {
        setSmhatOpen(false);
        setSelection([]);
        toast.success(`Pesquisa SMHAT2 enviada para ${peopleLabel(enviados)}`);
      },
      onError: () => toast.error('Não consegui enviar a pesquisa. Tente de novo.'),
    });
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(buildInviteUrl(displayName));
      toast.success('Link copiado');
    } catch {
      toast.error('Não consegui copiar o link');
    }
  };

  const hasRoster = athletes.length > 0;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{copy.description}</p>
        </div>
        <div className={styles.actions}>
          {papel === 'psicologo' ? (
            <Button variant="ghost" onClick={() => void handleCopyInvite()}>
              <Link2 />
              Copiar link de convite
            </Button>
          ) : null}
          {canSendSmhat ? (
            <Button onClick={() => setSmhatOpen(true)} disabled={!hasRoster}>
              <Mail />
              Enviar pesquisa SMHAT2
            </Button>
          ) : null}
        </div>
      </header>

      <div className={styles.filters}>
        <div className={styles.searchWrap}>
          <Search className={styles.searchIcon} aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.chips} role="group" aria-label="Filtros">
          {chips.map((chip) => (
            <Chip
              key={chip.id}
              size="sm"
              selected={filter === chip.id}
              aria-pressed={filter === chip.id}
              onClick={() => setFilter(chip.id)}
            >
              {chip.label} · {chip.count}
            </Chip>
          ))}
        </div>
      </div>

      {isPending ? (
        <div className={styles.loading} aria-busy="true">
          {Array.from({ length: LOADING_ROWS }, (_, index) => (
            <Skeleton key={`row-${index}`} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : null}

      {isError ? (
        <ErrorState
          className={styles.empty}
          title={`Não consegui carregar o ${copy.person.toLowerCase()}`}
          description="Tente de novo em instantes."
          onRetry={() => void refetch()}
        />
      ) : null}

      {!isPending && !isError && !hasRoster ? (
        <EmptyState
          className={styles.empty}
          title={copy.emptyTitle}
          description={copy.emptyDescription}
        />
      ) : null}

      {!isPending && !isError && hasRoster && visible.length === 0 ? (
        <EmptyState
          className={styles.empty}
          title="Nada encontrado"
          description="Ajuste a busca ou os filtros para ver mais gente."
          action={
            <Button variant="ghost" onClick={clearFilters}>
              Limpar filtros
            </Button>
          }
        />
      ) : null}

      {visible.length > 0 ? (
        <>
          <RosterTable
            athletes={visible}
            categories={categories}
            now={now}
            selectedIds={selectedIds}
            showClubColumns={isClub}
            labels={{
              person: copy.person,
              group: copy.group,
              since: copy.since,
              view: copy.view,
              remove: copy.remove,
              createGroup: copy.createGroup,
            }}
            getAthleteHref={getAthleteHref}
            onToggle={toggleOne}
            onToggleAll={toggleAllVisible}
            onSelectCategory={(athleteId, categoria) => applyCategory([athleteId], categoria)}
            onCreateCategory={(athleteId, categoria) => applyCategory([athleteId], categoria, true)}
            onRemove={handleRemoveRequest}
          />
          <footer className={styles.footer}>
            <p>
              Mostrando {visible.length} de {athletes.length} · ordenado por nome
            </p>
            <p>{copy.footnote}</p>
          </footer>
        </>
      ) : null}

      <RosterActionBar
        count={selectedIds.length}
        categories={categories}
        showSmhat={canSendSmhat}
        createGroupLabel={copy.createGroup}
        defineGroupLabel={copy.defineGroup}
        onSendSmhat={() => setSmhatOpen(true)}
        onSelectCategory={(categoria) => applyCategory(selectedIds, categoria)}
        onCreateCategory={(categoria) => applyCategory(selectedIds, categoria, true)}
        onClear={() => setSelection([])}
      />

      {canSendSmhat ? (
        <SendSmhatDialog
          open={smhatOpen}
          onOpenChange={setSmhatOpen}
          athletes={athletes}
          selectedIds={selectedIds}
          initialScope={initialScope}
          institutionLabel={copy.institutionLabel}
          rosterLabel={t('conjunto')}
          isSending={sendSmhat.isPending}
          now={now}
          onSend={handleSendSmhat}
        />
      ) : null}

      <RemoveAthleteDialog
        open={athleteToRemove !== null}
        athleteName={athleteToRemove?.nome ?? null}
        listNoun={listNoun}
        institutionLabel={copy.institutionLabel}
        isRemoving={revogarVinculo.isPending}
        onOpenChange={(open) => {
          if (!open && !revogarVinculo.isPending) setAthleteToRemove(null);
        }}
        onConfirm={handleRemoveConfirm}
      />
    </div>
  );
}
