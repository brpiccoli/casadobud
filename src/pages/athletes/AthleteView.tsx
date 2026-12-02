import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { IntegrationSyncPanel } from '@/components/integration/IntegrationSyncPanel';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tag } from '@/components/ui/tag';
import { ROUTES } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { fetchAthleteClinical } from '@/features/athletes/athletes.service';
import type { AthleteClinicalSnapshot, Passo3Desfecho } from '@/features/athletes/athletes.types';
import {
  fetchIntegrationFlowStatuses,
  fetchParticipantIntegrationSync,
  formatVinculoRevogadoBanner,
  type IntegrationFlowStatus,
  type IntegrationParticipantSync,
} from '@/features/integration';

import { athleteViewStyles as styles } from './AthleteView.styles';
import type { AthleteViewLocationState, Passo3Draft } from './AthleteView.types';

const EMPTY_PASSO3: Passo3Draft = {
  eixos: { severidade: 2, complexidade: 2, incerteza: 2, naoResposta: 2 },
  desfecho: null,
  notaClinica: '',
};

export function AthleteView() {
  const { participanteId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { nonSelectionBanner, trilha } = useVocabulary();
  const [data, setData] = useState<AthleteClinicalSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [passo3, setPasso3] = useState<Passo3Draft>(EMPTY_PASSO3);
  const [sync, setSync] = useState<IntegrationParticipantSync | null>(null);
  const [clubFlows, setClubFlows] = useState<IntegrationFlowStatus[]>([]);
  const state = (location.state as AthleteViewLocationState | null) ?? {};

  useEffect(() => {
    if (trilha !== 'clube' && participanteId) {
      navigate(`${ROUTES.participant}/${participanteId}`, { replace: true });
    }
  }, [trilha, navigate, participanteId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    // Auditoria mock: acesso_individual gravado antes do render clínico.
    void Promise.all([
      fetchAthleteClinical(participanteId),
      fetchParticipantIntegrationSync(participanteId),
      fetchIntegrationFlowStatuses(),
    ]).then(([snapshot, participantSync, flows]) => {
      if (cancelled) return;
      if (!snapshot) {
        setDenied(true);
        setData(null);
      } else {
        setDenied(false);
        setData(snapshot);
      }
      setSync(participantSync);
      setClubFlows(
        flows.filter((flow) =>
          ['smhat2_clube', 'checkin_prescrito', 'rastreio_gatilho', 'desvinculo_revogacao'].includes(
            flow.flowId,
          ),
        ),
      );
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [participanteId]);

  const savePasso3 = () => {
    if (!passo3.desfecho) {
      toast.error('Escolha um desfecho antes de salvar');
      return;
    }
    toast.success('Registro do Passo 3 salvo (mock · auditado · só para você)');
    setPasso3(EMPTY_PASSO3);
  };

  if (loading) {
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

  if (denied || !data) {
    return (
      <div className={styles.root}>
        <EmptyState
          title="Acesso negado"
          description="RBAC_NEGADO · este atleta está fora dos seus grupos ou o papel não permite visão individual."
          action={
            <Button variant="ghost" onClick={() => navigate(ROUTES.charts)}>
              Voltar aos gráficos
            </Button>
          }
        />
      </div>
    );
  }

  const { participante, baseline, prescricao } = data;

  return (
    <div className={styles.root}>
      <p className={styles.breadcrumb}>
        <Link to={ROUTES.charts} className={styles.breadcrumbLink}>
          Gráficos
        </Link>
        {' › '}
        {participante.nome}
      </p>

      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{participante.nome}</h1>
          <p className={styles.meta}>
            {participante.categoria}
            {participante.posicao ? ` · ${participante.posicao}` : null}
          </p>
          <div className={styles.chips}>
            {prescricao ? (
              <Tag tone="accent">Prescrição ativa · check-in {prescricao.cadencia}</Tag>
            ) : null}
            <Tag>{data.alertasAbertos} alertas abertos</Tag>
            {state.origem === 'fila' ? <Tag tone="neutral">Aberto pela fila</Tag> : null}
          </div>
        </div>
        <div className={styles.actions}>
          <Button
            variant="ghost"
            onClick={() =>
              navigate(ROUTES.rastreioOpcional, {
                state: { origem: 'visao_atleta', participanteId: participante.id },
              })
            }
          >
            Disparar pesquisa
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              navigate(ROUTES.alertsCare, {
                state: { origem: 'visao_atleta', participanteId: participante.id, alertaId: state.alertaId },
              })
            }
            disabled={data.alertasAbertos === 0}
          >
            Registrar contato
          </Button>
        </div>
      </header>

      <Banner>{nonSelectionBanner}</Banner>

      {sync?.vinculoRevogado ? (
        <Banner>
          {formatVinculoRevogadoBanner(sync.vinculoRevogado.revogadoEm)} Pedidos pendentes
          aparecem como Cancelados. Companion: Sair da instituição ainda bloqueado.
        </Banner>
      ) : null}

      <IntegrationSyncPanel
        compact
        title="Sync Clube · Onda 5"
        flows={clubFlows}
        sync={sync}
      />

      <div className={styles.grid}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Linha do tempo clínica</h2>
          <ul className="flex flex-col gap-2">
            {data.linhaTempo.map((point) => (
              <li key={point.id} className="flex items-center justify-between text-ui-sm">
                <span>
                  {point.label}
                  {point.marco ? ` · ${point.marco}` : null}
                </span>
                <span className={styles.muted}>
                  PHQ-9 {point.phq9} · GAD-7 {point.gad7}
                </span>
              </li>
            ))}
          </ul>
          <p className={styles.auditNote}>Item 9 nunca aparece como número nesta tela.</p>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Radar dos 7 domínios</h2>
          <ul className="flex flex-col gap-2">
            {data.radar.map((row) => (
              <li key={row.dominio} className="grid grid-cols-[1fr_auto_auto] gap-3 text-ui-sm">
                <span>{row.dominio}</span>
                <span>{row.atual}%</span>
                <span className={styles.muted}>ant. {row.anterior}%</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Bem-estar vs. linha de base</h2>
          {baseline.ready ? (
            <>
              <p className="text-ui-sm text-foreground">
                {baseline.diasAbaixo > 0
                  ? `${baseline.diasAbaixo} dias abaixo da base · z ${baseline.z}`
                  : 'Composto dentro da banda ±1 DP (21 dias).'}
              </p>
              <p className={styles.muted}>{baseline.checkinsCount} check-ins · série mock</p>
            </>
          ) : (
            <p className={styles.muted}>
              Mínimo de 10 check-ins para a linha de base (tem {baseline.checkinsCount}).
            </p>
          )}
          {!prescricao ? (
            <Button className="mt-3" variant="ghost" onClick={() => navigate(ROUTES.prescribeCheckin)}>
              Prescrever check-in
            </Button>
          ) : (
            <p className={`${styles.muted} mt-3`}>
              Prescrição · {prescricao.diasRestantes} dias restantes · adesão {prescricao.adesaoPct}%
            </p>
          )}
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Histórico de pesquisas e desfechos</h2>
          <ul className="flex flex-col gap-2">
            {data.historico.map((item) => (
              <li key={item.id} className="text-ui-sm">
                <span className="font-medium text-foreground">{item.titulo}</span>
                <span className={styles.muted}>
                  {' '}
                  · {item.detalhe} · {item.quando}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.cardWide}>
          <h2 className={styles.cardTitle}>Ficha do Passo 3 · avaliação clínica</h2>
          <div className={styles.formGrid}>
            {(
              [
                ['severidade', 'Severidade'],
                ['complexidade', 'Complexidade'],
                ['incerteza', 'Incerteza diagnóstica'],
                ['naoResposta', 'Não-resposta'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className={styles.label}>
                {label}
                <input
                  className={styles.input}
                  type="number"
                  min={1}
                  max={5}
                  value={passo3.eixos[key]}
                  onChange={(event) =>
                    setPasso3((current) => ({
                      ...current,
                      eixos: { ...current.eixos, [key]: Number(event.target.value) },
                    }))
                  }
                />
              </label>
            ))}
            <label className={styles.label}>
              Desfecho
              <select
                className={styles.input}
                value={passo3.desfecho ?? ''}
                onChange={(event) =>
                  setPasso3((current) => ({
                    ...current,
                    desfecho: (event.target.value || null) as Passo3Desfecho | null,
                  }))
                }
              >
                <option value="">Selecione…</option>
                <option value="tratar_aqui">Tratar aqui</option>
                <option value="rastrear_mais">Rastrear mais</option>
                <option value="encaminhar">Encaminhar</option>
              </select>
            </label>
            <label className={`${styles.label} sm:col-span-2`}>
              Nota clínica
              <textarea
                className={styles.textarea}
                value={passo3.notaClinica}
                onChange={(event) =>
                  setPasso3((current) => ({ ...current, notaClinica: event.target.value }))
                }
                placeholder="Visível só para você · nunca vai ao chat, LLM ou Bud Lab"
              />
            </label>
          </div>
          <p className={styles.auditNote}>Registro auditado · visível só para você</p>
          <Button className="mt-3" onClick={savePasso3}>
            Salvar registro
          </Button>
        </section>
      </div>
    </div>
  );
}
