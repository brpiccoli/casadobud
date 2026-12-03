import type { ChartBarrasPareadasProps } from './ChartBarrasPareadas.types';
import { ChartVisual } from './ChartVisual';

export function ChartBarrasPareadas({ chart, showAxis }: ChartBarrasPareadasProps) {
  return <ChartVisual chart={{ ...chart, kind: 'bar' }} showAxis={showAxis} />;
}
