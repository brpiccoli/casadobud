import { cn } from '@/lib/utils';

import { ChartLocalPeriodSelect } from './ChartLocalPeriodSelect';
import { chartCardFrameVariants, chartCardStyles as styles } from './ChartCard.styles';
import type { ChartCardFooterMeta, ChartCardFrameProps } from './ChartCard.types';

function formatFooterMeta(meta: ChartCardFooterMeta): string[] {
  const parts: string[] = [];
  if (meta.n !== undefined && meta.n !== '') parts.push(`n=${meta.n}`);
  if (meta.period) parts.push(meta.period);
  if (meta.notices) parts.push(meta.notices);
  return parts;
}

export function ChartCardFrame({
  title,
  tag,
  menu,
  headerExtra,
  footer,
  footerMeta,
  children,
  className,
  bodyClassName,
  footerClassName,
  scopeLabel,
  editing = false,
  highlighted = false,
  selected = false,
  dragging = false,
  atMinSize = false,
  minSizeHint,
  dragHandle,
  resizeHandle,
  onSelect,
  localPeriod,
  onLocalPeriodChange,
  showLocalPeriod = false,
}: ChartCardFrameProps) {
  const metaParts = footerMeta ? formatFooterMeta(footerMeta) : [];
  const hasMeta = metaParts.length > 0;
  const hasLegacyFooter = footer != null && footer !== false && footer !== '';

  return (
    <article
      className={cn(
        chartCardFrameVariants({ editing, highlighted, selected, dragging, atMinSize }),
        className,
      )}
      onClick={onSelect}
      tabIndex={onSelect ? 0 : undefined}
    >
      <header className={styles.header}>
        {dragHandle}
        {tag}
        <h3 className={styles.title}>{title}</h3>
        {headerExtra}
        {showLocalPeriod ? (
          <ChartLocalPeriodSelect value={localPeriod} onChange={onLocalPeriodChange} />
        ) : null}
        {menu}
      </header>
      <div className={cn(styles.body, bodyClassName)}>{children}</div>
      {hasMeta ? (
        <p className={cn(styles.footerMeta, footerClassName)}>
          {metaParts.map((part, index) => (
            <span key={`${part}-${index}`}>
              {index > 0 ? <span className={styles.footerMetaSep}> · </span> : null}
              {part}
            </span>
          ))}
        </p>
      ) : hasLegacyFooter ? (
        typeof footer === 'string' || typeof footer === 'number' ? (
          <p className={cn(styles.footer, footerClassName)}>{footer}</p>
        ) : (
          <div className={cn(styles.footer, footerClassName)}>{footer}</div>
        )
      ) : null}
      {scopeLabel ? <p className={styles.scope}>Categoria: {scopeLabel}</p> : null}
      {minSizeHint}
      {resizeHandle}
    </article>
  );
}
