import type { IconSource } from '../icons/Icon.jsx';
export type BannerLabel = 'dismiss';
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
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<BannerLabel, string>>;
}
export declare function Banner(props: BannerProps): React.JSX.Element;
