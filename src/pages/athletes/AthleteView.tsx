import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { AthleteCheckinsCard } from '@/components/athletes/AthleteCheckinsCard';
import { AthleteInterventionsCard } from '@/components/athletes/AthleteInterventionsCard';
import { AthleteRadarCard } from '@/components/athletes/AthleteRadarCard';
import { AthleteTimelineCard } from '@/components/athletes/AthleteTimelineCard';
import type { AthleteCardMenuItem } from '@/components/athletes/AthleteCards.types';
import { RegisterInterventionDialog } from '@/components/athletes/RegisterInterventionDialog';
import type { RegisterInterventionSubmit } from '@/components/athletes/RegisterInterventionDialog.types';
import { PrescribeCheckinDialog } from '@/components/club/PrescribeCheckinDialog';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { BackBreadcrumb } from '@/components/layout/BackBreadcrumb';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES, rosterPath } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { formatAlertCount } from '@/features/athletes/athletes.utils';
import { formatVinculoRevogadoBanner } from '@/features/integration';
import { rosterTitle } from '@/features/roster/roster.utils';
import {
  useAthleteClinicalQuery,
  useRegisterInterventionMutation,
} from '@/hooks/useAthleteClinical';

import { athleteChipVariants, athleteViewStyles as styles } from './AthleteView.styles';
import type { AthleteViewLocationState } from './AthleteView.types';

export function AthleteView() {
  const { participanteId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { trilha, t } = useVocabulary();
  const state = (location.state as AthleteViewLocationState | null) ?? {};
  const [dialogOpen, setDialogOpen] = useState(false);
  const [prescribeOpen, setPrescribeOpen] = useState(false);
  const query = useAthleteClinicalQuery(participanteId);
  const registerIntervention = useRegisterInterventionMutation(participanteId);
  const data = query.data ?? null;
  const now = useMemo(() => new Date(query.dataUpdatedAt), [query.dataUpdatedAt]);

  useEffect(() => {
    if (trilha !== 'clube' && participanteId) {
      navigate(`${ROUTES.participant}/${participanteId}`, { replace: true, state: location.state });
    }
  }, [trilha, navigate, participanteId, location.state]);

  if (query.isPending) {
    return (
      <div className={styles.root}>
        <Skeleton className="h-8 w-64 rounded-lg" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <div className="grid gap-4 @3xl/main:grid-cols-2">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className={styles.root}>
        <ErrorState onRetry={() => void query.refetch()} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.root}>
        <EmptyState
          title="Acesso negado"
          description="Este atleta está fora dos seus grupos ou o seu perfil não permite ver a ficha individual."
          action={
            <Button variant="ghost" onClick={() => navigate(ROUTES.charts)}>
              Voltar aos gráficos
            </Button>
          }
        />
      </div>
    );
  }

  const { participante, prescricao, alertasAbertos, vinculoRevogadoEm } = data;
  const cameFromRoster = state.origem === 'elenco';
  const backTo = cameFromRoster ? rosterPath(trilha) : ROUTES.charts;
  const backLabel = cameFromRoster ? rosterTitle(trilha, t) : 'Gráficos';

  const openCharts = () => navigate(ROUTES.charts);
  const chartsMenu: AthleteCardMenuItem[] = [
    { id: 'graficos', label: 'Abrir nos Gráficos', onSelect: openCharts },
  ];

  const submitIntervention = (input: RegisterInterventionSubmit) => {
    registerIntervention.mutate(
      { ...input, participanteId: participante.id },
      {
        onSuccess: () => {
          setDialogOpen(false);
          toast.success('Intervenção registrada. Só você vê.');
        },
        onError: () => toast.error('Não foi possível registrar. Tente de novo.'),
      },
    );
  };

  return (
    <div className={styles.root}>
      <BackBreadcrumb to={backTo} backLabel={backLabel} currentLabel={participante.nome} />

      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{participante.nome}</h1>
          <div className={styles.chips}>
            <span className={athleteChipVariants()}>
              {participante.categoria}
              {participante.posicao ? ` · ${participante.posicao.toLowerCase()}` : null}
            </span>
            {prescricao ? (
              <span className={athleteChipVariants({ tone: 'accent' })}>
                Prescrição ativa · check-in {prescricao.cadencia}
              </span>
            ) : null}
            {alertasAbertos.length > 0 ? (
              <span className={athleteChipVariants({ tone: 'warning' })}>
                {formatAlertCount(alertasAbertos.length)}
              </span>
            ) : null}
          </div>
        </div>
        <Button
          className={styles.cta}
          onClick={() => setDialogOpen(true)}
          disabled={vinculoRevogadoEm !== null}
        >
          <Check aria-hidden />
          Registrar intervenção
        </Button>
      </header>

      {vinculoRevogadoEm ? (
        <Banner>
          {formatVinculoRevogadoBanner(vinculoRevogadoEm)} Pedidos pendentes aparecem como
          cancelados.
        </Banner>
      ) : null}

      <div className={styles.grid}>
        <div className={styles.timeline}>
          <AthleteTimelineCard points={data.linhaTempo} menuItems={chartsMenu} />
        </div>
        <div className={styles.radar}>
          <AthleteRadarCard radar={data.radar} menuItems={chartsMenu} />
        </div>
        <div className={styles.checkins}>
          <AthleteCheckinsCard
            baseline={data.baseline}
            prescricao={prescricao}
            checkins={data.checkins}
            onOpenCharts={openCharts}
            onPrescribe={() => setPrescribeOpen(true)}
          />
        </div>
        <div className={styles.interventions}>
          <AthleteInterventionsCard intervencoes={data.intervencoes} now={now} />
        </div>
      </div>

      <RegisterInterventionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        athleteName={participante.nomeCurto}
        alertasAbertos={alertasAbertos}
        preferredAlertaId={state.alertaId}
        isSaving={registerIntervention.isPending}
        onSubmit={submitIntervention}
      />
      <PrescribeCheckinDialog
        open={prescribeOpen}
        onOpenChange={setPrescribeOpen}
        initialParticipanteId={participante.id}
      />
    </div>
  );
}
