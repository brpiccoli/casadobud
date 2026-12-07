import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { AthleteCheckinsCard } from '@/components/athletes/AthleteCheckinsCard';
import { AthleteInterventionsCard } from '@/components/athletes/AthleteInterventionsCard';
import { AthleteRadarCard } from '@/components/athletes/AthleteRadarCard';
import {
  AthleteResumoHeaderButton,
  AthleteResumoPanel,
} from '@/components/athletes/AthleteResumoPanel';
import { AthleteRevokedPanel } from '@/components/athletes/AthleteRevokedPanel';
import { AthleteTimelineCard } from '@/components/athletes/AthleteTimelineCard';
import type { AthleteCardMenuItem } from '@/components/athletes/AthleteCards.types';
import { RegisterInterventionDialog } from '@/components/athletes/RegisterInterventionDialog';
import type { RegisterInterventionSubmit } from '@/components/athletes/RegisterInterventionDialog.types';
import { PrescribeCheckinDialog } from '@/components/club/PrescribeCheckinDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { BackBreadcrumb } from '@/components/layout/BackBreadcrumb';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES, rosterPath } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { formatOpenAlertChip } from '@/features/athletes/athletes.utils';
import {
  MOCK_CHECKIN_PRESCRITO,
  MOCK_SMHAT_JANELAS,
  buildParticipantRevokedView,
} from '@/features/integration';
import { rosterTitle } from '@/features/roster/roster.utils';
import {
  useAthleteClinicalQuery,
  useAthleteResumosQuery,
  useGenerateAthleteResumoMutation,
  useRegisterInterventionMutation,
} from '@/hooks/useAthleteClinical';

import { athleteChipVariants, athleteViewStyles as styles } from './AthleteView.styles';
import type { AthleteViewLocationState } from './AthleteView.types';

function pendingLabelsFor(participanteId: string): string[] {
  const labels: string[] = [];
  for (const prescrito of MOCK_CHECKIN_PRESCRITO) {
    if (prescrito.participanteId !== participanteId) continue;
    if (prescrito.status === 'cancelada') {
      labels.push(`Check-in ${prescrito.cadencia}`);
    }
  }
  for (const janela of MOCK_SMHAT_JANELAS) {
    if (janela.participanteId !== participanteId) continue;
    if (janela.status === 'cancelada') {
      labels.push(`Pesquisa · ${janela.nome}`);
    }
  }
  return labels;
}

function alertChipTone(
  alertas: Array<{ nivel: string; reaberturaN?: number }>,
): 'warning' | 'danger' {
  const first = alertas[0];
  if (!first) return 'warning';
  if (first.nivel === 'vermelho' || first.nivel === 'vermelho_urgente' || (first.reaberturaN ?? 0) > 0) {
    return 'danger';
  }
  return 'warning';
}

export function AthleteView() {
  const { participanteId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { trilha, t } = useVocabulary();
  const state = (location.state as AthleteViewLocationState | null) ?? {};
  const [dialogOpen, setDialogOpen] = useState(false);
  const [prescribeOpen, setPrescribeOpen] = useState(false);
  const [activeResumoId, setActiveResumoId] = useState<string | null>(null);
  const [resumoPinned, setResumoPinned] = useState(false);
  const query = useAthleteClinicalQuery(participanteId);
  const resumosQuery = useAthleteResumosQuery(participanteId);
  const registerIntervention = useRegisterInterventionMutation(participanteId);
  const generateResumo = useGenerateAthleteResumoMutation(participanteId);
  const data = query.data ?? null;
  const now = useMemo(() => new Date(query.dataUpdatedAt), [query.dataUpdatedAt]);
  const resumos = resumosQuery.data ?? [];
  const resolvedResumoId =
    resumoPinned && activeResumoId && resumos.some((item) => item.id === activeResumoId)
      ? activeResumoId
      : (resumos[0]?.id ?? null);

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

  const { participante, prescricao, alertasAbertos, vinculoRevogado, vinculoRevogadoEm } = data;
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

  const runGenerateResumo = () => {
    generateResumo.mutate(undefined, {
      onSuccess: (entry) => {
        if (!entry) {
          toast.error('Não foi possível gerar o resumo.');
          return;
        }
        setActiveResumoId(entry.id);
        setResumoPinned(false);
        toast.success(`Resumo versão ${entry.version} pronto.`);
      },
      onError: () => toast.error('Não foi possível gerar o resumo.'),
    });
  };

  const selectResumoVersion = (id: string) => {
    setActiveResumoId(id);
    setResumoPinned(true);
  };

  if (vinculoRevogadoEm && vinculoRevogado) {
    const revokedMeta = buildParticipantRevokedView(participante.id);
    return (
      <div className={styles.root}>
        <BackBreadcrumb to={backTo} backLabel={backLabel} currentLabel={participante.nome} />
        <AthleteRevokedPanel
          nome={participante.nome}
          categoriaLabel={`${participante.categoria}${
            participante.posicao ? ` · ${participante.posicao.toLowerCase()}` : ''
          }`}
          vinculo={vinculoRevogado}
          alertas={alertasAbertos}
          intervencoes={data.intervencoes}
          trilha="clube"
          pendingLabels={
            revokedMeta?.pendingLabels.length
              ? revokedMeta.pendingLabels
              : pendingLabelsFor(participante.id)
          }
          groupBefore={revokedMeta?.groupBefore}
          groupAfter={revokedMeta?.groupAfter}
          groupLabel={participante.categoria}
        />
      </div>
    );
  }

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
              <span className={athleteChipVariants({ tone: alertChipTone(alertasAbertos) })}>
                {formatOpenAlertChip(alertasAbertos)}
              </span>
            ) : null}
          </div>
        </div>
        <div className={styles.actions}>
          <AthleteResumoHeaderButton
            disabled={generateResumo.isPending}
            onClick={runGenerateResumo}
          />
          <Button className={styles.cta} onClick={() => setDialogOpen(true)}>
            <Check aria-hidden />
            Registrar intervenção
          </Button>
        </div>
      </header>

      {resumos.length > 0 ? (
        <AthleteResumoPanel
          versions={resumos}
          activeId={resolvedResumoId}
          isGenerating={generateResumo.isPending}
          onGenerate={runGenerateResumo}
          onSelectVersion={selectResumoVersion}
        />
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
          <AthleteInterventionsCard
            intervencoes={data.intervencoes}
            alertasAbertos={alertasAbertos}
            now={now}
            onRegistrarIntervencao={() => setDialogOpen(true)}
          />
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
