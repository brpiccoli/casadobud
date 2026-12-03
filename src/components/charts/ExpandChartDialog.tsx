import { useMemo } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { buildPointDetailMock } from '@/features/charts/charts.mocks';
import { useVocabulary } from '@/contexts/VocabularyContext';

import { ChartCard } from './ChartCard';
import type { ExpandChartDialogProps } from './ChartCard.types';

export function ExpandChartDialog({
  chart,
  onClose,
  onAction,
  papel: papelProp,
}: ExpandChartDialogProps) {
  const { papel: vocabPapel, t } = useVocabulary();
  const papel = papelProp ?? vocabPapel;
  const isPsicologo = papel === 'psicologo';

  const people = useMemo(() => {
    if (!chart || !isPsicologo) return [];
    return buildPointDetailMock(chart.id);
  }, [chart, isPsicologo]);

  const suppressedPoints =
    chart && (chart.kind === 'line' || chart.kind === 'bar' || chart.kind === 'area')
      ? chart.points.filter((point) => point.k !== undefined && point.k < 5)
      : [];

  return (
    <Dialog open={chart !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-3xl" showCloseButton>
        <DialogTitle className="sr-only">{chart?.title ?? 'Gráfico'}</DialogTitle>
        <DialogDescription className="sr-only">
          Visualização ampliada do gráfico
          {isPsicologo ? ' com detalhe por pessoa' : ' agregada'}.
        </DialogDescription>
        {chart ? (
          <div className="flex flex-col gap-4">
            <ChartCard
              chart={chart}
              onAction={(action, nextChart) => {
                if (action === 'expand') return;
                onAction(action, nextChart);
                if (action === 'delete') onClose();
              }}
              className="h-[min(55vh,420px)]"
              showAxis
            />

            {isPsicologo ? (
              <div className="rounded-xl border border-border bg-card/60 px-4 py-3">
                <p className="mb-2 text-ui-sm font-medium text-foreground">
                  {t('participante', { plural: true })} neste ponto
                </p>
                <p className="mb-3 text-meta text-muted-foreground">
                  Ordem alfabética · só dos seus grupos · o acesso individual fica registrado
                </p>
                <ul className="grid max-h-48 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {people.map((person) => (
                    <li
                      key={person.id}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-ui-sm text-foreground"
                    >
                      <span>{person.nome}</span>
                      {person.valor != null ? (
                        <span className="text-muted-foreground">{person.valor}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card/60 px-4 py-3 text-ui-sm text-muted-foreground">
                Visão de gestão: somente agregados. Nenhum nome é exibido.
                {suppressedPoints.length > 0
                  ? ` ${suppressedPoints.length} ponto(s) com poucos participantes permanecem ocultos para proteger o anonimato.`
                  : null}
              </div>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
