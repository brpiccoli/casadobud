import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { cloneElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { SeriesChart } from '@/features/charts/charts.types';

import { ChartArea } from './ChartArea';
import { ChartBarras } from './ChartBarras';
import { ChartBarrasH } from './ChartBarrasH';
import { ChartBarrasPareadas } from './ChartBarrasPareadas';
import { ChartLinha } from './ChartLinha';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactElement<{ width: number; height: number }>;
    }) => cloneElement(children, { width: 480, height: 260 }),
  };
});

const CHART: SeriesChart = {
  id: 'axis',
  kind: 'bar',
  origin: 'custom',
  title: 'Check-ins por dia',
  footer: '',
  layout: { x: 0, y: 0, w: 4, h: 2 },
  eixoX: 'Dia da semana',
  eixoY: 'Check-ins',
  points: [
    { label: 'Seg', value: 22, comparison: 17 },
    { label: 'Ter', value: 31, comparison: 24 },
  ],
};

describe('rótulos dos eixos', () => {
  it.each([
    ['linha', <ChartLinha key="l" chart={CHART} showAxis />],
    ['barras', <ChartBarras key="b" chart={CHART} showAxis />],
    ['barras pareadas', <ChartBarrasPareadas key="p" chart={CHART} showAxis />],
    ['área', <ChartArea key="a" chart={CHART} showAxis />],
    ['barras horizontais', <ChartBarrasH key="h" chart={CHART} />],
  ])('mostra os dois rótulos em %s', (_name, element) => {
    render(element);

    expect(screen.getByText('Dia da semana')).toBeInTheDocument();
    expect(screen.getByText('Check-ins')).toBeInTheDocument();
  });

  it('mostra os rótulos sem pedir o eixo quando o gráfico tem rótulos', () => {
    render(<ChartLinha chart={CHART} />);

    expect(screen.getByText('Dia da semana')).toBeInTheDocument();
  });

  it('não mostra eixo quando o gráfico não tem rótulos', () => {
    const { container } = render(
      <ChartBarras chart={{ ...CHART, eixoX: undefined, eixoY: undefined }} />,
    );

    expect(screen.queryByText('Dia da semana')).not.toBeInTheDocument();
    expect(container.querySelector('.recharts-xAxis')).toBeNull();
  });
});
