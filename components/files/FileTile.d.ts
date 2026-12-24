export type FileTileLabel = 'remove';
export interface FileTileProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  /** e.g. "4.2 MB" */
  size?: string;
  /** Icon family; inferred from extension when omitted */
  kind?: 'image' | 'video' | 'audio' | 'code' | 'archive' | 'doc';
  /** Meta text after size, e.g. "Converted" */
  status?: string;
  /** 0–100 shows an upload bar instead of meta */
  progress?: number;
  /** Red meta line */
  error?: string;
  onRemove?: () => void;
  /** Extra right-side controls */
  actions?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<FileTileLabel, string>>;
}
export declare function FileTile(props: FileTileProps): React.JSX.Element;
