import type { IconSource } from '../icons/Icon.jsx';
export interface ComposerItem {
  id: string;
  label: string;
  icon?: IconSource;
  description?: string;
  group?: string;
  keywords?: string[];
}
export type RichComposerLabel = 'noMatches' | 'send';
export interface RichComposerProps {
  placeholder?: string;
  /** @-mention items, inserted as atomic chips */
  mentions?: ComposerItem[];
  /** /-command items, executed via onCommand */
  commands?: ComposerItem[];
  hint?: React.ReactNode;
  /** Left toolbar slot */
  actions?: React.ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  onSubmit?: (value: { text: string; mentions: { id: string; label: string }[] }) => void;
  onCommand?: (item: ComposerItem) => void;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<RichComposerLabel, string>>;
}
export declare function RichComposer(props: RichComposerProps): React.JSX.Element;
