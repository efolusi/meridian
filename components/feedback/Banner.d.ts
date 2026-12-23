import type { IconSource } from '../icons/Icon.jsx';
export interface BannerProps {
  /** @default 'neutral' */
  tone?: 'neutral' | 'brand' | 'warning' | 'danger';
  /** Icon: a glyph or a Lucide name */
  icon?: IconSource;
  /** Action slot, rendered as-is. */
  action?: React.ReactNode;
  /** Shows a dismiss ✕ */
  onDismiss?: () => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}
export declare function Banner(props: BannerProps): React.JSX.Element;
