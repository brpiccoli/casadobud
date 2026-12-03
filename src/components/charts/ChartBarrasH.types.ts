import type { ChartPoint } from '@/features/charts/charts.types';

export interface ChartBarrasHProps {
  chart: {
    points: ChartPoint[];
    highlightIndex?: number;
    /** Rótulo das categorias (fica à esquerda, na vertical). */
    eixoX?: string;
    /** Rótulo dos valores (fica abaixo da escala). */
    eixoY?: string;
  };
  showAxis?: boolean;
  className?: string;
}
