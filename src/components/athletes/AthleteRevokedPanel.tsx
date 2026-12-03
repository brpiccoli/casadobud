import { Check, Lock, Minus, Unlink, Ban } from 'lucide-react';

import { Banner } from '@/components/feedback/Banner';
import {
  formatVinculoRevogadoBanner,
  formatVinculoRevogadoChip,
} from '@/features/integration';

import {
  athleteRevokedPanelStyles as styles,
  historyStatusVariants,
  revokedChipVariants,
} from './AthleteRevokedPanel.styles';
import type { AthleteRevokedPanelProps } from './AthleteRevokedPanel.types';
import {
  buildRevokedBannerDetail,
  buildRevokedHistoryItems,
} from './AthleteRevokedPanel.utils';

export function AthleteRevokedPanel({
  nome,
  categoriaLabel,
  vinculo,
  alertas,
  intervencoes,
  trilha,
  pendingLabels = [],
  groupBefore,
  groupAfter,
  groupLabel,
}: AthleteRevokedPanelProps) {
  const history = buildRevokedHistoryItems(alertas, intervencoes, trilha);
  const historyTitle =
    trilha === 'clube' ? 'Alertas e fichas do Passo 3' : 'Alertas e registros de contato';
  const leftLabels =
    trilha === 'clube'
      ? [
          'Linha do tempo SMHAT2, radar e bem-estar vs. base',
          'Elenco, filtros, gráficos e agregados',
        ]
      : [
          'Linha do tempo de PHQ-2, GAD-2 e qualidade de vida',
          'Uso do Bud e ritmo de uso',
          'Listas, filtros, gráficos e agregados do grupo',
        ];

  const groupNote =
    groupLabel && groupBefore !== undefined && groupAfter !== undefined
      ? `${groupLabel} passou de ${groupBefore} para ${groupAfter} ${
          trilha === 'clube' ? 'atletas' : 'pessoas'
        }`
      : null;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{nome}</h1>
          <div className={styles.chips}>
            <span className={revokedChipVariants()}>{categoriaLabel}</span>
            <span className={revokedChipVariants({ tone: 'danger' })}>
              <Unlink className="size-3.5" aria-hidden />
              {formatVinculoRevogadoChip(vinculo.revogadoEm)}
            </span>
          </div>
        </div>
        <span className={styles.readonly}>
          <Lock className="size-3.5" aria-hidden />
          Somente leitura · sem ações clínicas
        </span>
      </header>

      <Banner tone="danger" icon={<Unlink aria-hidden />}>
        <p className={styles.bannerTitle}>{formatVinculoRevogadoBanner(vinculo.revogadoEm)}</p>
        <p className={styles.bannerDetail}>
          {buildRevokedBannerDetail(nome, vinculo, trilha)}
        </p>
      </Banner>

      <div className={styles.layout}>
        <section className={styles.history} aria-label={historyTitle}>
          <h2 className={styles.historyTitle}>Histórico · {historyTitle}</h2>
          {history.length === 0 ? (
            <p className={styles.historyEmpty}>Sem registros desta pessoa</p>
          ) : (
            <ul className={styles.historyList}>
              {history.map((item) => (
                <li key={item.id} className={styles.historyRow}>
                  <div className={styles.historyBody}>
                    <p className={styles.historyItemTitle}>{item.title}</p>
                    <p className={styles.historyItemDetail}>{item.detail}</p>
                  </div>
                  <span className={historyStatusVariants({ tone: item.tone })}>
                    {item.statusLabel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className={styles.summary} aria-label="O que mudou com a revogação">
          <h2 className={styles.summaryTitle}>O que mudou com a revogação</h2>

          <div className={styles.summarySection}>
            <p className={styles.summaryLabel}>Continua aqui</p>
            <ul className={styles.summaryList}>
              <li className={`${styles.summaryItem} ${styles.summaryItemKeep}`}>
                <Check className={styles.summaryIconKeep} aria-hidden />
                <span>
                  {trilha === 'clube'
                    ? 'Alertas, fichas do Passo 3 e notas'
                    : 'Alertas, registros de contato e notas'}{' '}
                  · registro clínico por 5 anos
                </span>
              </li>
              <li className={`${styles.summaryItem} ${styles.summaryItemKeep}`}>
                <Check className={styles.summaryIconKeep} aria-hidden />
                <span>Termo e consentimento · prova e auditoria</span>
              </li>
            </ul>
          </div>

          <div className={styles.summarySection}>
            <p className={styles.summaryLabel}>Saiu da casadobud na hora</p>
            <ul className={styles.summaryList}>
              {leftLabels.map((label) => (
                <li key={label} className={styles.summaryItem}>
                  <Minus className={styles.summaryIconGone} aria-hidden />
                  <span>
                    {label}
                    {groupNote && label.includes('agregados') ? ` · ${groupNote}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.summarySection}>
            <p className={styles.summaryLabel}>Pedidos pendentes</p>
            <ul className={styles.summaryList}>
              {pendingLabels.length === 0 ? (
                <li className={styles.summaryItem}>
                  <Ban className={styles.summaryIconCancel} aria-hidden />
                  <span>Nenhum pedido pendente</span>
                </li>
              ) : (
                pendingLabels.map((label) => (
                  <li key={label} className={styles.summaryItem}>
                    <Ban className={styles.summaryIconCancel} aria-hidden />
                    <span>
                      {label} · <strong>Cancelado</strong>
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
