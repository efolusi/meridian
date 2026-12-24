import type { IconSource } from '../icons/Icon.jsx';
export type DocumentCardLabel = 'copy' | 'expand' | 'collapse';
export interface DocumentCardProps {
  title: React.ReactNode;
  /** Muted meta, e.g. "1,240 words" */
  meta?: React.ReactNode;
  /** Icon name. Default 'file-text' */
  icon?: IconSource;
  /** Clipped height in px before expand. Default 200 */
  collapsedHeight?: number;
  defaultOpen?: boolean;
  onCopy?: (text: string) => void;
  /** Extra header action buttons */
  actions?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<DocumentCardLabel, string>>;
}
export declare function DocumentCard(props: DocumentCardProps): React.JSX.Element;
