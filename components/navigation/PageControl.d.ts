export type PageControlLabel = 'page';
export interface PageControlProps {
  count: number;
  /** Active index, 0-based @default 0 */
  index?: number;
  onChange?: (index: number) => void;
  /** aria-label prefix @default 'Page' ('Halaman' with `lang="id"`) */
  label?: string;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<PageControlLabel, string>>;
}
export declare function PageControl(props: PageControlProps): React.JSX.Element;
