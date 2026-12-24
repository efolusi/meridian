export type CodeBlockLabel = 'code' | 'copy' | 'copied' | 'failed' | 'copiedNote' | 'showAll' | 'collapse';
export interface CodeBlockProps {
  /** The code's language, shown in the header and naming the block, e.g. "bash" */
  language?: string;
  /** Overrides language in the header, e.g. a filename */
  title?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<CodeBlockLabel, string>>;
  /** Scroll beyond this height */
maxHeight?: number | string;
  /** Collapse to `clipHeight` with a "show more" control */
  clip?: boolean;
  /** Collapsed height in px @default 240 */
  clipHeight?: number;
  /** The code text */
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}
export declare function CodeBlock(props: CodeBlockProps): React.JSX.Element;
