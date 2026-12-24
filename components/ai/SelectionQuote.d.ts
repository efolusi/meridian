import type { IconSource } from '../icons/Icon.jsx';
export interface SelectionAction {
  id: string;
  label: string;
  icon?: IconSource;
}
export type SelectionQuoteLabel = 'quote';
export interface SelectionQuoteProps {
  /** The selectable content */
  children: React.ReactNode;
  /** Toolbar buttons. Default: one "Quote" action */
  actions?: SelectionAction[];
  onAction?: (id: string, text: string) => void;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<SelectionQuoteLabel, string>>;
}
export declare function SelectionQuote(props: SelectionQuoteProps): React.JSX.Element;
