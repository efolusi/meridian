export interface ExceptionFrame {
  /** Function name */
  fn: string;
  /** e.g. 'api/users.ts:32:11' */
  loc: string;
  active?: boolean;
  /** Dimmed framework frame */
  internal?: boolean;
}
export interface ExceptionSourceLine {
  no: number;
  text: string;
  active?: boolean;
}
export type ExceptionLabel = 'frames.one' | 'frames.other' | 'source';
export interface ExceptionProps {
  /** e.g. 'TypeError' */
  type?: string;
  message: React.ReactNode;
  frames?: ExceptionFrame[];
  source?: { title: string; lines: ExceptionSourceLine[] };
  defaultOpen?: boolean;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<ExceptionLabel, string>>;
}
export declare function Exception(props: ExceptionProps): React.JSX.Element;
