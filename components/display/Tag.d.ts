import type { IconSource } from '../icons/Icon.jsx';
export type TagLabel = 'remove';
export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Icon: a glyph or a Lucide name, leading */
  icon?: IconSource;
  /** Shows a remove ✕ button */
  onRemove?: (e: React.MouseEvent) => void;
  onClick?: (e: React.MouseEvent) => void;
  children?: React.ReactNode;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<TagLabel, string>>;
}
export declare function Tag(props: TagProps): React.JSX.Element;
