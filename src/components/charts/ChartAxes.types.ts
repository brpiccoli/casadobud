export type AxisDomain = [number | string, number | string];

export interface CategoryAxisProps {
  show?: boolean;
  label?: string;
  interval?: number | 'preserveStartEnd';
}

export interface ValueAxisProps {
  show?: boolean;
  label?: string;
  domain?: AxisDomain;
}
