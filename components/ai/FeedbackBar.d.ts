export type FeedbackBarLabel = 'good' | 'bad' | 'copy' | 'regenerate';
export interface FeedbackBarProps {
  /** Fires 'up' | 'down' | null (toggled off) */
  onFeedback?: (dir: 'up' | 'down' | null) => void;
  /** Copies this text on the copy button */
  copyText?: string;
  onCopy?: () => void;
  /** Shows the regenerate button */
  onRetry?: () => void;
  /** Muted note after the buttons */
  note?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<FeedbackBarLabel, string>>;
}
export declare function FeedbackBar(props: FeedbackBarProps): React.JSX.Element;
