export type AxisDomain = [number | string, number | string];

export type CategoryTickInterval = number | 'preserveStartEnd';

export interface CategoryAxisProps {
  show?: boolean;
  label?: string;
  /** Default `preserveStartEnd` evita sobreposição quando o caller não calcula o intervalo. */
  interval?: CategoryTickInterval;
}

export interface ValueAxisProps {
  show?: boolean;
  label?: string;
  domain?: AxisDomain;
}
