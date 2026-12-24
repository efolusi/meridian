export interface CitationSource { title: string; url?: string; domain?: string; description?: string; }
export type CitationLabel = 'source' | 'sourceTitled' | 'domain' | 'previous' | 'next';
export interface CitationProps {
  /** Superscript number */
  index: number;
  href?: string;
  /** Tooltip + aria label */
  title?: string;
  /** Hover preview card(s) with pager when 2+ */
  sources?: CitationSource[];
  onClick?: (e: React.MouseEvent) => void;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<CitationLabel, string>>;
}
export interface Source { index?: number; title: string; url?: string; domain?: string; }
export interface SourceListProps {
  sources: Source[];
  /** @default 'Sources' ('Sumber' with `lang="id"`) */
  title?: string;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
}
export declare function Citation(props: CitationProps): React.JSX.Element;
export declare function SourceList(props: SourceListProps): React.JSX.Element;
