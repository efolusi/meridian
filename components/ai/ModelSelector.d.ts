export interface ModelOption {
  id: string;
  name: string;
  /** Shown muted next to the name */
  provider?: string;
  /** Second line in the list */
  hint?: string;
  /** Small uppercase tag, e.g. 'New' */
  badge?: string;
}
export type ModelSelectorLabel = 'choose';
export interface ModelSelectorProps {
  models: ModelOption[];
  /** Selected model id */
  value?: string;
  onChange?: (id: string) => void;
  /** Panel direction @default 'top'. */
  side?: 'top' | 'bottom';
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<ModelSelectorLabel, string>>;
}
export declare function ModelSelector(props: ModelSelectorProps): React.JSX.Element;
