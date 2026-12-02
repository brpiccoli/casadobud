import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

import { Banner } from '@/components/feedback/Banner';
import { IntegrationSyncPanel } from '@/components/integration/IntegrationSyncPanel';
import { ROUTES } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import {
  fetchIntegrationFlowStatuses,
  fetchParticipantIntegrationSync,
  fetchUsoAgregadoMock,
  formatVinculoRevogadoBanner,
  type IntegrationFlowStatus,
  type IntegrationParticipantSync,
} from '@/features/integration';

import { participantViewStyles as styles } from './ParticipantView.styles';

/** Visão do participante · trilha Instituição (Figma 147:381 / card P1). */
export function ParticipantView() {
  const { participanteId = 'part-01' } = useParams();
  const { nonSelectionBanner, t } = useVocabulary();
  const [sync, setSync] = useState<IntegrationParticipantSync | null>(null);
  const [flows, setFlows] = useState<IntegrationFlowStatus[]>([]);
  const [usoResumo, setUsoResumo] = useState('Carregando uso agregado…');

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchParticipantIntegrationSync(participanteId),
      fetchIntegrationFlowStatuses(),
      fetchUsoAgregadoMock(6),
    ]).then(([participantSync, allFlows, uso]) => {
      if (cancelled) return;
      setSync(participantSync);
      setFlows(
        allFlows.filter((flow) =>
          ['pesquisa_saude_instituicao', 'uso_agregado', 'desvinculo_revogacao', 'risco_chat'].includes(
            flow.flowId,
          ),
        ),
      );
      if (uso.kAnonimatoBloqueado) {
        setUsoResumo('Grupo pequeno demais para mostrar (K_ANONIMATO).');
      } else {
        const day = uso.uso[0];
        setUsoResumo(
          day
            ? `Ativo · ${day.atividadesConcluidas} atividades · ${day.minutosVoz} min de voz do app (agregado, sem conteúdo).`
            : 'Ainda sem uso registrado neste período.',
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [participanteId]);

  const ultimaPesquisa = sync?.pesquisaSaude[0] ?? null;

  return (
    <div className={styles.root}>
      <p className={styles.breadcrumb}>
        <Link to={ROUTES.charts} className="hover:text-foreground">
          Gráficos
        </Link>
        {' › '}
        {t('participante')} {participanteId}
      </p>
      <h1 className={styles.title}>Visão do {t('participante')}</h1>
      <p className={styles.meta}>
        Histórico de pesquisas de saúde, alertas e adesão · sync mock até RPCs Companion Onda 5.
      </p>
      <Banner>{nonSelectionBanner}</Banner>

      {sync?.vinculoRevogado ? (
        <Banner>
          {formatVinculoRevogadoBanner(sync.vinculoRevogado.revogadoEm)} Novos dados não chegam.
        </Banner>
      ) : null}

      <IntegrationSyncPanel
        compact
        title="Sync Instituição · Onda 5"
        flows={flows}
        sync={sync}
      />

      <div className={styles.grid}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Pesquisas do ciclo</h2>
          <p className={styles.meta}>
            {ultimaPesquisa
              ? `Última concluída · PHQ-2 ${ultimaPesquisa.phq2} · GAD-2 ${ultimaPesquisa.gad2}${
                  ultimaPesquisa.gad2Positivo || ultimaPesquisa.phq2Positivo
                    ? ' · corte → âmbar (mock ingest)'
                    : ''
                }`
              : 'Primeira pesquisa pendente · aguarda Companion.'}
          </p>
        </section>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Alertas</h2>
          <p className={styles.meta}>
            Sinais de risco (sem conteúdo): {sync?.sinaisRisco.length ?? 0} · fila em Alertas e
            cuidado.
          </p>
        </section>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Uso do Companion</h2>
          <p className={styles.meta}>{usoResumo}</p>
        </section>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Notas</h2>
          <p className={styles.meta}>
            Sem Passo 3 na trilha Instituição. Ver console em{' '}
            <Link to={ROUTES.integration} className="underline">
              /integracao
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
