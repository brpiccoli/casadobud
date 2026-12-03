import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router';

import { AthleteRevokedPanel } from '@/components/athletes/AthleteRevokedPanel';
import { BackBreadcrumb } from '@/components/layout/BackBreadcrumb';
import { ROUTES, rosterPath } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import type { AlertaSeed } from '@/features/alerts/alerts.types';
import type { AthleteIntervention } from '@/features/athletes/athletes.types';
import {
  fetchParticipantIntegrationSync,
  fetchParticipantRevokedView,
  fetchUsoAgregadoMock,
  type IntegrationParticipantSync,
  type ParticipantRevokedViewModel,
} from '@/features/integration';
import { rosterTitle } from '@/features/roster/roster.utils';
import type { AthleteViewLocationState } from '@/pages/athletes/AthleteView.types';

import { participantViewStyles as styles } from './ParticipantView.styles';

interface ParticipantRevokedState {
  view: ParticipantRevokedViewModel;
  alertas: AlertaSeed[];
  intervencoes: AthleteIntervention[];
}

/** Visão do participante · trilha Instituição (Figma 147:381 / 168:2). */
export function ParticipantView() {
  const { participanteId = 'part-01' } = useParams();
  const location = useLocation();
  const { trilha, t } = useVocabulary();
  const [sync, setSync] = useState<IntegrationParticipantSync | null>(null);
  const [revoked, setRevoked] = useState<ParticipantRevokedState | null>(null);
  const [usoResumo, setUsoResumo] = useState('Carregando uso agregado…');
  const state = (location.state as AthleteViewLocationState | null) ?? {};
  const cameFromRoster = state.origem === 'elenco';
  const backTo = cameFromRoster ? rosterPath(trilha) : ROUTES.charts;
  const backLabel = cameFromRoster ? rosterTitle(trilha, t) : 'Gráficos';

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchParticipantIntegrationSync(participanteId),
      fetchParticipantRevokedView(participanteId),
      fetchUsoAgregadoMock(6),
    ]).then(([participantSync, revokedView, uso]) => {
      if (cancelled) return;
      setSync(participantSync);
      setRevoked(revokedView);
      if (uso.kAnonimatoBloqueado) {
        setUsoResumo('Grupo pequeno demais para mostrar, para proteger o anonimato.');
      } else {
        const day = uso.uso[0];
        setUsoResumo(
          day
            ? `Ativo · ${day.atividadesConcluidas} atividades · ${day.minutosVoz} min de voz no app (agregado, sem conteúdo).`
            : 'Ainda sem uso registrado neste período.',
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [participanteId]);

  const ultimaPesquisa = sync?.pesquisaSaude[0] ?? null;
  const sinaisRisco = sync?.sinaisRisco.length ?? 0;

  if (revoked) {
    const { view, alertas, intervencoes } = revoked;
    return (
      <div className={styles.root}>
        <BackBreadcrumb to={backTo} backLabel={backLabel} currentLabel={view.nome} />
        <AthleteRevokedPanel
          nome={view.nome}
          categoriaLabel={view.grupoLabel}
          vinculo={view.vinculo}
          alertas={alertas}
          intervencoes={intervencoes}
          trilha="instituicao"
          pendingLabels={view.pendingLabels}
          groupBefore={view.groupBefore}
          groupAfter={view.groupAfter}
          groupLabel={view.grupoLabel}
        />
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <BackBreadcrumb
        to={backTo}
        backLabel={backLabel}
        currentLabel={t('participante', { maiuscula: true })}
      />
      <h1 className={styles.title}>Visão do {t('participante')}</h1>
      <p className={styles.meta}>Histórico de pesquisas de saúde, alertas e adesão.</p>

      <div className={styles.grid}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Pesquisas do ciclo</h2>
          <p className={styles.meta}>
            {ultimaPesquisa
              ? `Última concluída · PHQ-2 ${ultimaPesquisa.phq2} · GAD-2 ${ultimaPesquisa.gad2}${
                  ultimaPesquisa.gad2Positivo || ultimaPesquisa.phq2Positivo
                    ? ' · acima do ponto de atenção'
                    : ''
                }`
              : 'Primeira pesquisa ainda não respondida.'}
          </p>
        </section>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Alertas</h2>
          <p className={styles.meta}>
            {sinaisRisco === 0
              ? 'Nenhum sinal de risco recente.'
              : `${sinaisRisco} ${sinaisRisco === 1 ? 'sinal de risco recente' : 'sinais de risco recentes'}.`}{' '}
            A fila fica em Alertas e cuidado.
          </p>
        </section>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Uso do app</h2>
          <p className={styles.meta}>{usoResumo}</p>
        </section>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Notas</h2>
          <p className={styles.meta}>Sem avaliação clínica individual nesta visão.</p>
        </section>
      </div>
    </div>
  );
}
