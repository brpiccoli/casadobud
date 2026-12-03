import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { RegisterInterventionDialog } from '@/components/athletes/RegisterInterventionDialog';
import type { RegisterInterventionSubmit } from '@/components/athletes/RegisterInterventionDialog.types';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tag } from '@/components/ui/tag';
import { athletePath } from '@/constants/routes';
import { fecharAlerta } from '@/features/alerts/alerts.service';
import { alertLevelLabel } from '@/features/athletes/athletes.utils';
import { useAlertasAbertosQuery } from '@/hooks/useAlertasAbertos';
import { useRegisterInterventionMutation } from '@/hooks/useAthleteClinical';
import { queryClient } from '@/lib/queryClient';
import { queryKeys } from '@/lib/queryKeys';

import { alertsCareStyles as styles } from './AlertsCare.styles';
import type { AlertsCareLocationState } from './AlertsCare.types';

export function AlertsCare() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as AlertsCareLocationState | null) ?? {};
  const query = useAlertasAbertosQuery();
  const [selectedId, setSelectedId] = useState(state.alertaId ?? '');
  const [dialogOpen, setDialogOpen] = useState(false);

  const alertas = useMemo(() => query.data ?? [], [query.data]);
  const selected = alertas.find((item) => item.id === selectedId) ?? alertas[0] ?? null;
  const participanteId = selected?.participanteId ?? '';
  const revoked = Boolean(selected?.vinculoRevogadoEm);
  const registerIntervention = useRegisterInterventionMutation(participanteId);
  const alertasDoAtleta = useMemo(
    () => (participanteId ? alertas.filter((item) => item.participanteId === participanteId) : []),
    [alertas, participanteId],
  );

  const submitIntervention = (input: RegisterInterventionSubmit) => {
    if (!participanteId) return;
    registerIntervention.mutate(
      { ...input, participanteId },
      {
        onSuccess: () => {
          setDialogOpen(false);
          toast.success('Contato registrado. Só você vê.');
        },
        onError: () => toast.error('Não foi possível registrar. Tente de novo.'),
      },
    );
  };

  const encerrarAlerta = () => {
    if (!selected) return;
    fecharAlerta(selected.id);
    void queryClient.invalidateQueries({ queryKey: queryKeys.alertasAbertos });
    toast.success('Alerta encerrado.');
  };

  if (query.isPending) {
    return (
      <div className={styles.root}>
        <Skeleton className="h-8 w-64 rounded-lg" />
        <Skeleton className="h-40 w-full rounded-xl" />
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

  return (
    <div className={styles.root}>
      <div>
        <h1 className={styles.title}>Alertas e cuidado</h1>
        <p className={styles.subtitle}>
          Acompanhe a fila de alertas, registre a intervenção e veja o prazo de cada um.
        </p>
      </div>

      {alertas.length === 0 ? (
        <EmptyState
          title="Nenhum alerta aberto"
          description="Quando algum alerta abrir, ele aparece aqui."
        />
      ) : (
        <>
          <ul className={styles.list}>
            {alertas.map((alerta) => (
              <li key={alerta.id}>
                <button
                  type="button"
                  className={styles.row}
                  aria-pressed={selected?.id === alerta.id}
                  onClick={() => setSelectedId(alerta.id)}
                >
                  <div>
                    <p className={styles.rowName}>{alerta.nome}</p>
                    <div className={styles.rowMeta}>
                      <p className={styles.muted}>
                        {alerta.origemLabel} · {alerta.slaLabel}
                      </p>
                      {alerta.vinculoRevogadoEm ? (
                        <span className={styles.revokedBadge}>vínculo revogado</span>
                      ) : null}
                    </div>
                  </div>
                  <Tag>{alertLevelLabel(alerta.nivel)}</Tag>
                </button>
              </li>
            ))}
          </ul>

          {selected ? (
            <section className={styles.detail} aria-label={`Alerta de ${selected.nome}`}>
              <p className={styles.detailTitle}>{selected.nome}</p>
              <p className={styles.muted}>
                {selected.origemLabel} · {selected.slaLabel}
                {revoked ? ' · vínculo revogado' : ''}
              </p>
              {participanteId ? (
                <p className={styles.muted}>
                  {revoked
                    ? 'Esta pessoa saiu do vínculo. Você ainda pode registrar o contato e encerrar o alerta.'
                    : 'Ao registrar a intervenção você pode fechar este alerta.'}
                  {!revoked &&
                  (selected.nivel === 'vermelho' || selected.nivel === 'vermelho_urgente')
                    ? ' Se o prazo vencer, a casadobud aciona o plano de emergência.'
                    : ''}
                </p>
              ) : (
                <p className={styles.muted}>
                  Este alerta é do grupo. Registre a intervenção na ficha de cada atleta.
                </p>
              )}
              <div className={styles.actions}>
                {participanteId ? (
                  revoked ? (
                    <>
                      <Button type="button" onClick={() => setDialogOpen(true)}>
                        <Check aria-hidden />
                        Registrar contato
                      </Button>
                      <Button type="button" variant="ghost" onClick={encerrarAlerta}>
                        Encerrar
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button type="button" onClick={() => setDialogOpen(true)}>
                        <Check aria-hidden />
                        Registrar intervenção
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() =>
                          navigate(athletePath(participanteId), {
                            state: { origem: 'fila', alertaId: selected.id },
                          })
                        }
                      >
                        Abrir ficha do atleta
                      </Button>
                    </>
                  )
                ) : null}
              </div>
            </section>
          ) : null}
        </>
      )}

      {selected && participanteId ? (
        <RegisterInterventionDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          athleteName={selected.nome}
          alertasAbertos={alertasDoAtleta}
          preferredAlertaId={selected.id}
          isSaving={registerIntervention.isPending}
          onSubmit={submitIntervention}
        />
      ) : null}
    </div>
  );
}
