import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { IntegrationSyncPanel } from '@/components/integration/IntegrationSyncPanel';
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/ui/button';
import {
  COMPANION_BLOCKER_PREFIX,
  fetchIntegrationFlowStatuses,
  getIngestLog,
  runDemoIngestPass,
  type IntegrationFlowStatus,
} from '@/features/integration';

import { integrationStatusStyles as styles } from './IntegrationStatus.styles';

/** Console Onda 5 · só lado casadobud (contratos / ingest mock / status). */
export function IntegrationStatus() {
  const [flows, setFlows] = useState<IntegrationFlowStatus[]>([]);
  const [logTick, setLogTick] = useState(0);

  const refresh = () => {
    void fetchIntegrationFlowStatuses().then(setFlows);
    setLogTick((n) => n + 1);
  };

  useEffect(() => {
    refresh();
  }, []);

  const log = getIngestLog();

  return (
    <div className={styles.root}>
      <div>
        <h1 className={styles.title}>Integração Companion</h1>
        <p className={styles.subtitle}>
          Onda 5 · contratos e ingest mock no casadobud. Sem implementação do app.
        </p>
      </div>

      <Banner>
        {COMPANION_BLOCKER_PREFIX} Cada fluxo abaixo depende do card App v3 · Integração
        correspondente (Bruno / Companion).
      </Banner>

      <div className={styles.actions}>
        <Button
          type="button"
          onClick={() => {
            void runDemoIngestPass().then(() => {
              toast.success('Passagem de ingest mock executada (SMHAT2 + risco)');
              refresh();
            });
          }}
        >
          Simular ingest mock
        </Button>
        <Button type="button" variant="ghost" onClick={refresh}>
          Atualizar status
        </Button>
      </div>

      <IntegrationSyncPanel flows={flows} />

      <section className={styles.log} aria-label="Log de ingest" key={logTick}>
        <h2 className={styles.logTitle}>Histórico de ingest (sessão)</h2>
        {log.length === 0 ? (
          <p className={styles.meta}>Nenhum evento ainda. Use “Simular ingest mock”.</p>
        ) : (
          <ul>
            {log.slice(0, 20).map((entry) => (
              <li key={entry.correlationId} className={styles.logItem}>
                <span className="font-medium text-foreground">{entry.eventType}</span>
                <span className={styles.meta}>
                  {' '}
                  · {entry.flowId} · {new Date(entry.occurredAt).toLocaleString('pt-BR')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
