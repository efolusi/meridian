export type LoaderLabel = 'thinking' | 'loading';
export interface LoaderProps {
  /** 'pulse' | 'shimmer' */
  variant?: 'pulse' | 'shimmer';
  /** Trailing animated ellipsis */
  dots?: boolean;
  /** Cycle duration in seconds */
  duration?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<LoaderLabel, string>>;
}
export declare function Loader(props: LoaderProps): React.JSX.Element;
