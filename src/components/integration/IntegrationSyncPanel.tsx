import { formatVinculoRevogadoBanner } from '@/features/integration';

import { integrationSyncPanelStyles as styles } from './IntegrationSyncPanel.styles';
import type { IntegrationSyncPanelProps } from './IntegrationSyncPanel.types';

function stateLabel(state: string): string {
  switch (state) {
    case 'awaiting_companion':
      return 'Aguardando Companion';
    case 'mock_local':
      return 'Mock local';
    case 'ingested':
      return 'Ingerido';
    case 'blocked_companion':
      return 'Bloqueado no Companion';
    default:
      return state;
  }
}

export function IntegrationSyncPanel({
  flows = [],
  sync = null,
  compact = false,
  title = 'Integração Companion · Onda 5',
}: IntegrationSyncPanelProps) {
  return (
    <section className={styles.root} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.meta}>
        Lado casadobud: contratos + ingest mock. Telas e RPCs do app ficam nos cards Companion.
      </p>

      {flows.length > 0 ? (
        <ul className={`${styles.list} mt-3`}>
          {flows.map((flow) => (
            <li key={flow.flowId} className={styles.row}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={styles.rowTitle}>{flow.label}</span>
                <span className={styles.chip}>{stateLabel(flow.state)}</span>
              </div>
              {!compact ? (
                <>
                  <p className={styles.meta}>{flow.casadobudNotes}</p>
                  <p className={styles.blocker}>{flow.blocker}</p>
                </>
              ) : (
                <p className={styles.blocker}>{flow.blocker}</p>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {sync ? (
        <div className={styles.syncBlock}>
          {!sync.vinculoAtivo && sync.vinculoRevogado ? (
            <p className={styles.blocker} role="status">
              {formatVinculoRevogadoBanner(sync.vinculoRevogado.revogadoEm)}
            </p>
          ) : null}
          <p className={styles.meta}>
            Janelas SMHAT2: {sync.smhatJanelas.length} · respostas: {sync.smhatRespostas.length}
            {sync.smhatRespostas.some((r) => r.flagItem9)
              ? ' · flag_item9 (sem valor na UI)'
              : ''}
          </p>
          <p className={styles.meta}>
            Check-ins: {sync.checkins.length} · rastreios: {sync.rastreios.length} · pesquisas
            saúde: {sync.pesquisaSaude.length}
          </p>
          <p className={styles.meta}>
            Sinais de risco (sem conteúdo): {sync.sinaisRisco.length} · uso diário:{' '}
            {sync.usoDiario.length} dia(s)
          </p>
          {sync.rastreios.map((rast) => (
            <p key={rast.id} className={styles.meta}>
              Rastreio {rast.instrumento}: {rast.status}
              {rast.motivoRecusa ? ` · recusa: ${rast.motivoRecusa}` : ''}
              {rast.positivo ? ' · positivo → âmbar' : ''}
            </p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
