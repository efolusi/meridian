export type CopyFieldLabel = 'reveal' | 'hide' | 'copy' | 'copied' | 'failed' | 'copiedNote';
export interface CopyFieldProps extends React.HTMLAttributes<HTMLSpanElement> {
  label?: string;
  /** The copyable value (mono) */
  value: string;
  /** Mask with dots + reveal toggle */
  secret?: boolean;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<CopyFieldLabel, string>>;
}
export declare function CopyField(props: CopyFieldProps): React.JSX.Element;
