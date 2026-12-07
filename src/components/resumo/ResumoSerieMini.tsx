import { useId } from 'react';

import type { ResumoSerieMini as ResumoSerieMiniData } from '@/features/resumo/resumo.types';

import { resumoStyles as styles } from './Resumo.styles';

interface ResumoSerieMiniProps {
  serie: ResumoSerieMiniData;
}

const VIEW_W = 300;
const VIEW_H = 64;
const PAD_X = 4;
const PAD_Y = 6;

function buildPath(points: number[], min: number, max: number): string {
  if (points.length === 0) return '';
  const span = Math.max(max - min, 0.001);
  const step = points.length === 1 ? 0 : (VIEW_W - PAD_X * 2) / (points.length - 1);

  return points
    .map((value, index) => {
      const x = PAD_X + index * step;
      const y = VIEW_H - PAD_Y - ((value - min) / span) * (VIEW_H - PAD_Y * 2);
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}

export function ResumoSerieMini({ serie }: ResumoSerieMiniProps) {
  const bandId = useId();
  const values = serie.pontos;
  if (values.length === 0) return null;

  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const bandMin = serie.banda?.min ?? dataMin;
  const bandMax = serie.banda?.max ?? dataMax;
  const min = Math.min(dataMin, bandMin);
  const max = Math.max(dataMax, bandMax);
  const span = Math.max(max - min, 0.001);

  const bandTop = VIEW_H - PAD_Y - ((bandMax - min) / span) * (VIEW_H - PAD_Y * 2);
  const bandBottom = VIEW_H - PAD_Y - ((bandMin - min) / span) * (VIEW_H - PAD_Y * 2);
  const path = buildPath(values, min, max);

  return (
    <div className={styles.serieWrap}>
      {serie.titulo ? <p className={styles.sectionLabel}>{serie.titulo}</p> : null}
      <svg
        className={styles.serieChart}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label={serie.titulo || 'Série'}
      >
        {serie.banda ? (
          <rect
            x={PAD_X}
            y={Math.min(bandTop, bandBottom)}
            width={VIEW_W - PAD_X * 2}
            height={Math.abs(bandBottom - bandTop)}
            fill={`url(#${bandId})`}
            rx={4}
          />
        ) : null}
        <defs>
          <linearGradient id={bandId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mint)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--mint)" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <path d={path} fill="none" stroke="var(--mint)" strokeWidth={2} strokeLinejoin="round" />
        {values.map((value, index) => {
          const step = values.length === 1 ? 0 : (VIEW_W - PAD_X * 2) / (values.length - 1);
          const x = PAD_X + index * step;
          const y = VIEW_H - PAD_Y - ((value - min) / span) * (VIEW_H - PAD_Y * 2);
          return <circle key={`${serie.titulo}-${index}`} cx={x} cy={y} r={2.5} fill="var(--mint)" />;
        })}
      </svg>
    </div>
  );
}
