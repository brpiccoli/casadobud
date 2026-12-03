export type AxisDomain = [number | string, number | string];

export interface CategoryAxisProps {
  show?: boolean;
  label?: string;
}

export interface ValueAxisProps {
  show?: boolean;
  label?: string;
  domain?: AxisDomain;
}
