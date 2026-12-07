import { Plus, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DASHBOARD_CREATE_CTA } from '@/features/charts/charts.constants';
import { cn } from '@/lib/utils';

import { dashboardCreateCtaStyles as styles } from './DashboardCreateCta.styles';
import type { DashboardCreateCtaProps } from './DashboardCreateCta.types';

export function DashboardCreateCta({ onCreate, centered = false }: DashboardCreateCtaProps) {
  return (
    <div className={cn(styles.root, centered && styles.centered)}>
      <span className={styles.icon} aria-hidden>
        <Sparkles className="size-5" />
      </span>
      <div className={styles.copy}>
        <p className={styles.title}>{DASHBOARD_CREATE_CTA.title}</p>
        <p className={styles.description}>{DASHBOARD_CREATE_CTA.description}</p>
      </div>
      <Button className={styles.action} onClick={onCreate}>
        <Plus />
        {DASHBOARD_CREATE_CTA.action}
      </Button>
    </div>
  );
}
