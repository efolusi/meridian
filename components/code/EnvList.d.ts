export interface EnvVar {
  name: string;
  value: string;
  /** Masked until revealed */
  secret?: boolean;
}
export type EnvListLabel = 'copy' | 'reveal' | 'hide';
export interface EnvListProps {
  title?: string;
  vars: EnvVar[];
  /** Reveal secret values on mount. @default false */
  defaultOpen?: boolean;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<EnvListLabel, string>>;
}
export declare function EnvList(props: EnvListProps): React.JSX.Element;
