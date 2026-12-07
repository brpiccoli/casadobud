import { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ChartEditToolbar } from '@/components/charts/ChartEditToolbar';
import { ChartGrid } from '@/components/charts/ChartGrid';
import { DashboardCategorySelect } from '@/components/charts/DashboardCategorySelect';
import { DashboardPeriodSelect } from '@/components/charts/DashboardPeriodSelect';
import { DeleteChartDialog } from '@/components/charts/DeleteChartDialog';
import { NewChartDialog } from '@/components/charts/NewChartDialog';
import { OverdueSurveysPanel } from '@/components/charts/OverdueSurveysPanel';
import { RenameChartDialog } from '@/components/charts/RenameChartDialog';
import type { ChartCardAction } from '@/components/charts/ChartCard.types';
import { PrescribeCheckinDialog } from '@/components/club/PrescribeCheckinDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tag } from '@/components/ui/tag';
import { athletePath, participantPath, ROUTES } from '@/constants/routes';
import { MediaQuery } from '@/constants/styles';
import { useVocabulary } from '@/contexts/VocabularyContext';
import {
  fetchOverdueSurveys,
  sendAllSurveyReminders,
  sendSurveyReminder,
  wasRemindedToday,
} from '@/features/alerts/alerts.reminders';
import type { OverdueSurveyAthlete, OverdueSurveysSnapshot } from '@/features/alerts/alerts.types';
import {
  DEFAULT_CHART_LAYOUTS,
  DEFAULT_DASHBOARD_PERIOD,
  NEW_CHART_HIGHLIGHT_MS,
  SAVED_CHART_TOAST_DURATION_MS,
} from '@/features/charts/charts.constants';
import { chartGridStyle } from '@/features/charts/charts.layout';
import type {
  AlertQueueItem,
  ChartLayout,
  DashboardChart,
  DashboardPeriod,
} from '@/features/charts/charts.types';
import {
  applyVinculoRevogadoEffects,
  clearNewFlag,
  countAthletesInGroups,
  duplicateChart,
  insertAfter,
  removeChart,
  renameChart,
  restoreChart,
} from '@/features/charts/charts.utils';
import { COMPANION_APP_CONNECTED, getRecentDepartures } from '@/features/integration';
import type { GraphType } from '@/features/bud/bud.types';
import {
  useDashboardChartsQuery,
  useDashboardGroupsState,
  useDashboardPeriodState,
  usePersistDashboardGroups,
  usePersistDashboardPeriod,
  useUpdateDashboardCharts,
} from '@/hooks/useDashboardChartsQuery';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useRosterQuery } from '@/hooks/useRoster';
import type { ChartsLocationState } from '@/types/navigation.types';

import { chartsDashboardStyles as styles } from './ChartsDashboard.styles';

const SKELETON_LAYOUTS = [
  DEFAULT_CHART_LAYOUTS.fila_alertas,
  DEFAULT_CHART_LAYOUTS.compliance_janela,
  DEFAULT_CHART_LAYOUTS.engajamento_clube,
  DEFAULT_CHART_LAYOUTS.retrato_grupo,
  DEFAULT_CHART_LAYOUTS.semaforo_bemestar,
];

const NO_GROUPS: string[] = [];

export function ChartsDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, papel, trilha } = useVocabulary();
  const isDesktop = useMediaQuery(MediaQuery.desktop);
  const { data: storedPeriod } = useDashboardPeriodState();
  const persistPeriod = usePersistDashboardPeriod();
  const [periodOverride, setPeriodOverride] = useState<DashboardPeriod | null>(null);
  const period = periodOverride ?? storedPeriod?.period ?? DEFAULT_DASHBOARD_PERIOD;
  const [editing, setEditing] = useState(false);
  const [layoutDraft, setLayoutDraft] = useState<Record<string, ChartLayout> | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [chartPendingDelete, setChartPendingDelete] = useState<DashboardChart | null>(null);
  const [chartPendingRename, setChartPendingRename] = useState<DashboardChart | null>(null);
  const [newChartOpen, setNewChartOpen] = useState(false);
  const [prescribeOpen, setPrescribeOpen] = useState(false);
  const [overdueOpen, setOverdueOpen] = useState(false);
  const [overdueData, setOverdueData] = useState<OverdueSurveysSnapshot | null>(null);
  const [remindedTick, setRemindedTick] = useState(0);
  const { data: storedGroups } = useDashboardGroupsState();
  const persistGroups = usePersistDashboardGroups();
  const { data: roster } = useRosterQuery();
  const [groupsOverride, setGroupsOverride] = useState<string[] | null>(null);
  const [groupsDraft, setGroupsDraft] = useState<string[] | null>(null);
  const committedGroups = groupsOverride ?? storedGroups ?? NO_GROUPS;
  const groups = groupsDraft ?? committedGroups;
  const { data: charts = [], isPending } = useDashboardChartsQuery(period, groups);
  const updateCharts = useUpdateDashboardCharts();
  const savedToastRef = useRef<string | null>(null);

  const activeCountInScope = useMemo(
    () => countAthletesInGroups(roster?.athletes ?? [], groups),
    [roster?.athletes, groups],
  );

  const displayed = useMemo(() => {
    const withLayout = charts.map((chart) =>
      layoutDraft?.[chart.id] ? { ...chart, layout: layoutDraft[chart.id] } : chart,
    );
    return applyVinculoRevogadoEffects(withLayout, {
      departedCount: getRecentDepartures(),
      activeCount: activeCountInScope,
    });
  }, [charts, layoutDraft, activeCountInScope]);

  const selected = displayed.find((chart) => chart.id === selectedId) ?? null;
  const stacked = !isDesktop;
  const conjuntoLabel = t('conjunto');
  const subtitle =
    conjuntoLabel === 'elenco'
      ? 'O retrato vivo do seu elenco, montado por você.'
      : `O retrato vivo ${conjuntoLabel.startsWith('todos') ? `de ${conjuntoLabel}` : `do ${conjuntoLabel}`}, montado por você.`;

  useEffect(() => {
    const savedChartId = (location.state as ChartsLocationState | null)?.savedChartId;
    if (!savedChartId || savedToastRef.current === savedChartId) return;
    savedToastRef.current = savedChartId;
    navigate('.', { replace: true, state: {} });
    toast.success('Gráfico salvo no dashboard', {
      duration: SAVED_CHART_TOAST_DURATION_MS,
      action: {
        label: 'Desfazer',
        onClick: () =>
          updateCharts((current) => {
            const { charts: next } = removeChart(current, savedChartId);
            return next;
          }),
      },
    });
  }, [location.state, navigate, updateCharts]);

  useEffect(() => {
    if (!charts.some((chart) => chart.isNew)) return;
    const timer = window.setTimeout(() => {
      updateCharts((current) => clearNewFlag(current));
    }, NEW_CHART_HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [charts, updateCharts]);

  const captureLayouts = (nextCharts: DashboardChart[]) => {
    setLayoutDraft(Object.fromEntries(nextCharts.map((chart) => [chart.id, chart.layout])));
  };

  const enterEdit = () => {
    setLayoutDraft(Object.fromEntries(displayed.map((chart) => [chart.id, chart.layout])));
    setSelectedId(displayed[0]?.id ?? null);
    setGroupsDraft(committedGroups);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setLayoutDraft(null);
    setGroupsDraft(null);
  };

  const finishEdit = () => {
    if (groupsDraft) {
      setGroupsOverride(groupsDraft);
      persistGroups(groupsDraft);
    }
    if (layoutDraft) {
      updateCharts((current) =>
        current.map((chart) => ({ ...chart, layout: layoutDraft[chart.id] ?? chart.layout })),
      );
    }
    setEditing(false);
    setLayoutDraft(null);
    setGroupsDraft(null);
  };

  const handlePeriodChange = (next: DashboardPeriod) => {
    setPeriodOverride(next);
    persistPeriod(next);
  };

  const handleDuplicate = (chart: DashboardChart) => {
    updateCharts((current) => {
      const source = current.find((item) => item.id === chart.id) ?? chart;
      return insertAfter(current, chart.id, duplicateChart(source, crypto.randomUUID()));
    });
    toast.success('Gráfico duplicado');
  };

  const handleConfirmDelete = () => {
    if (!chartPendingDelete) return;

    const deletedId = chartPendingDelete.id;
    let removed: DashboardChart | null = null;
    let removedIndex = -1;

    updateCharts((current) => {
      const result = removeChart(current, deletedId);
      removed = result.removed;
      removedIndex = result.index;
      return result.charts;
    });

    const snapshot = removed;
    setChartPendingDelete(null);
    if (selectedId === deletedId) {
      setSelectedId(displayed.find((chart) => chart.id !== deletedId)?.id ?? null);
    }
    if (layoutDraft) {
      setLayoutDraft((current) => {
        if (!current) return current;
        const next = { ...current };
        delete next[deletedId];
        return next;
      });
    }

    if (!snapshot) return;

    toast('Gráfico excluído', {
      action: {
        label: 'Desfazer',
        onClick: () => updateCharts((current) => restoreChart(current, snapshot, removedIndex)),
      },
    });
  };

  const handleAction = (action: ChartCardAction, chart: DashboardChart) => {
    if (action === 'duplicate') {
      handleDuplicate(chart);
      return;
    }
    if (action === 'delete') {
      setChartPendingDelete(chart);
      return;
    }
    if (action === 'rename') {
      setChartPendingRename(chart);
    }
  };

  const openBuilder = (template?: GraphType) => {
    setNewChartOpen(false);
    navigate(ROUTES.chartBuilder, { state: template ? { template } : undefined });
  };

  const remindedTodayIds = useMemo(() => {
    void remindedTick;
    const ids = new Set<string>();
    for (const athlete of overdueData?.athletes ?? fetchOverdueSurveys().athletes) {
      if (wasRemindedToday(athlete.participanteId, athlete.janelaId)) {
        ids.add(athlete.participanteId);
      }
    }
    return ids;
  }, [overdueData, remindedTick]);

  const openOverduePanel = () => {
    setOverdueData(fetchOverdueSurveys());
    setOverdueOpen(true);
  };

  const handleRemindAthlete = (athlete: OverdueSurveyAthlete) => {
    const result = sendSurveyReminder(
      athlete.participanteId,
      athlete.janelaId,
      new Date(),
      COMPANION_APP_CONNECTED,
    );
    if (!result.ok && result.reason === 'already_today') {
      toast.message('Já enviamos um lembrete hoje para este atleta.');
      setRemindedTick((value) => value + 1);
      return;
    }
    if (!result.ok) return;
    setRemindedTick((value) => value + 1);
    toast.success('Lembrete enviado no app.');
  };

  const handleRemindAll = () => {
    if (!overdueData) return;
    const result = sendAllSurveyReminders(
      overdueData.janelaId,
      overdueData.athletes.map((athlete) => athlete.participanteId),
      new Date(),
      COMPANION_APP_CONNECTED,
    );
    setRemindedTick((value) => value + 1);
    if (result.reason === 'app_offline') return;
    if (result.sent === 0) {
      toast.message('Todos já receberam lembrete hoje.');
      return;
    }
    toast.success(
      result.sent === 1
        ? '1 lembrete enviado no app.'
        : `${result.sent} lembretes enviados no app.`,
    );
  };

  const handleAlertOpen = (item: AlertQueueItem) => {
    if (!item.participanteId) {
      if (item.actionLabel === 'ver') {
        openOverduePanel();
        return;
      }
      toast.message(item.titulo, { description: item.detalhe });
      return;
    }
    const path =
      trilha === 'clube' ? athletePath(item.participanteId) : participantPath(item.participanteId);
    navigate(path, {
      state: { origem: 'fila', alertaId: item.id },
    });
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Gráficos</h1>
          {editing ? null : <p className={styles.subtitle}>{subtitle}</p>}
        </div>

        {editing ? (
          <div className={styles.actions}>
            <DashboardCategorySelect
              options={roster?.categorias ?? NO_GROUPS}
              value={groups}
              onChange={setGroupsDraft}
            />
            <Button variant="ghost" onClick={cancelEdit}>
              <X />
              Cancelar
            </Button>
          </div>
        ) : (
          <div className={styles.actions}>
            <DashboardPeriodSelect
              value={period}
              onChange={handlePeriodChange}
              cicloLabel={t('ciclo')}
            />
            {committedGroups.length > 0 ? (
              <DashboardCategorySelect
                options={roster?.categorias ?? NO_GROUPS}
                value={committedGroups}
                readOnly
              />
            ) : null}
            <Button variant="ghost" onClick={enterEdit} disabled={charts.length === 0}>
              <Pencil />
              Editar layout
            </Button>
            <Button onClick={() => setNewChartOpen(true)}>
              <Plus />
              Novo gráfico
            </Button>
          </div>
        )}
      </header>

      {editing ? (
        <div className={styles.banner}>
          <Tag tone="accent">Modo edição</Tag>
          <p className={styles.bannerText}>
            Arraste os cards para reorganizar. Redimensione pelas bordas.
          </p>
        </div>
      ) : null}

      {isPending ? (
        <div className={styles.grid} aria-busy="true">
          {SKELETON_LAYOUTS.map((layout, index) => (
            <Skeleton
              key={`skeleton-${index}`}
              className="rounded-xl"
              style={chartGridStyle(layout, stacked)}
            />
          ))}
        </div>
      ) : null}

      {!isPending && displayed.length === 0 ? (
        <EmptyState
          className={styles.empty}
          title="Comece pelo Bud ou por um modelo"
          description="Peça um gráfico no chat ou escolha um tipo em Novo gráfico."
          action={
            <Button className={styles.emptyAction} onClick={() => setNewChartOpen(true)}>
              <Plus />
              Novo gráfico
            </Button>
          }
        />
      ) : null}

      {!isPending && displayed.length > 0 ? (
        <ChartGrid
          charts={displayed}
          editing={editing}
          stacked={stacked}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onAction={handleAction}
          onLayoutsChange={captureLayouts}
          onAlertOpen={handleAlertOpen}
          onPrescribeCheckin={() => setPrescribeOpen(true)}
          showNewChartSlot={trilha === 'clube' && papel === 'psicologo'}
          onNewChartSlot={() => setNewChartOpen(true)}
          onLocalPeriodChange={(chartId, period) => {
            updateCharts((current) =>
              current.map((item) =>
                item.id === chartId ? { ...item, periodoLocal: period } : item,
              ),
            );
          }}
        />
      ) : null}

      {editing ? (
        <ChartEditToolbar
          disabled={!selected}
          onDelete={() => selected && setChartPendingDelete(selected)}
          onFinish={finishEdit}
        />
      ) : null}

      <DeleteChartDialog
        chartTitle={chartPendingDelete?.title ?? null}
        onCancel={() => setChartPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
      <RenameChartDialog
        chartTitle={chartPendingRename?.title ?? null}
        onCancel={() => setChartPendingRename(null)}
        onConfirm={(title) => {
          if (!chartPendingRename) return;
          updateCharts((current) => renameChart(current, chartPendingRename.id, title));
          setChartPendingRename(null);
        }}
      />
      <NewChartDialog
        open={newChartOpen}
        onOpenChange={setNewChartOpen}
        onSelectTemplate={openBuilder}
        onCreateWithBud={() => openBuilder()}
      />
      <PrescribeCheckinDialog open={prescribeOpen} onOpenChange={setPrescribeOpen} />
      <OverdueSurveysPanel
        open={overdueOpen}
        data={overdueData}
        appConnected={COMPANION_APP_CONNECTED}
        remindedTodayIds={remindedTodayIds}
        onOpenChange={setOverdueOpen}
        onRemind={handleRemindAthlete}
        onRemindAll={handleRemindAll}
      />
    </div>
  );
}
