export type StatusDotLabel = 'success' | 'warning' | 'danger' | 'busy' | 'neutral';
export interface StatusDotProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** @default 'success' */
  status?: 'success' | 'warning' | 'danger' | 'busy' | 'neutral';
  label?: React.ReactNode;
  /** Text announced for the status; defaults to OK / Warning / Error / Busy / Offline */
  statusLabel?: string;
  /** Radiating pulse for live states */
  pulse?: boolean;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<StatusDotLabel, string>>;
}
export declare function StatusDot(props: StatusDotProps): React.JSX.Element;
