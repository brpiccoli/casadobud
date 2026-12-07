import { XAxis, YAxis } from 'recharts';

import {
  AXIS_LABEL_X_HEIGHT,
  AXIS_LABEL_X_HEIGHT_PLAIN,
  AXIS_LABEL_Y_WIDTH,
} from './ChartAxes.styles';
import { AXIS_TICK, bottomAxisLabel, leftAxisLabel } from './ChartAxes.utils';
import type { CategoryAxisProps, ValueAxisProps } from './ChartAxes.types';

export function CategoryAxis({
  show,
  label,
  interval = 'preserveStartEnd',
}: CategoryAxisProps) {
  if (!show) return null;
  return (
    <XAxis
      dataKey="label"
      axisLine={false}
      tickLine={false}
      tick={AXIS_TICK}
      interval={interval}
      minTickGap={12}
      height={label ? AXIS_LABEL_X_HEIGHT : AXIS_LABEL_X_HEIGHT_PLAIN}
      label={bottomAxisLabel(label)}
    />
  );
}

export function ValueAxis({ show, label, domain }: ValueAxisProps) {
  const visible = Boolean(show && label);
  return (
    <YAxis
      hide={!visible}
      width={visible ? AXIS_LABEL_Y_WIDTH : undefined}
      axisLine={false}
      tickLine={false}
      tick={false}
      domain={domain}
      label={visible ? leftAxisLabel(label) : undefined}
    />
  );
}
