import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

import { backBreadcrumbStyles as styles } from './BackBreadcrumb.styles';
import type { BackBreadcrumbProps } from './BackBreadcrumb.types';

export function BackBreadcrumb({ to, backLabel, currentLabel }: BackBreadcrumbProps) {
  return (
    <nav className={styles.root} aria-label="Navegação da página">
      <Link to={to} className={styles.link} aria-label={`Voltar para ${backLabel}`}>
        <ArrowLeft aria-hidden />
        {backLabel}
      </Link>
      <span className={styles.separator} aria-hidden>
        ›
      </span>
      <span className={styles.current} aria-current="page">
        {currentLabel}
      </span>
    </nav>
  );
}
