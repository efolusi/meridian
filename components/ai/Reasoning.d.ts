export type ReasoningLabel = 'thinking' | 'thought' | 'reasoning';
export interface ReasoningProps {
  /** Pulsing glyph + "Thinking…" header */
  streaming?: boolean;
  /** Header reads "Thought for <duration>" */
  duration?: string;
  /** Custom header text */
  label?: React.ReactNode;
  defaultOpen?: boolean;
  /** Controlled open state */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The reasoning text */
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<ReasoningLabel, string>>;
}
export declare function Reasoning(props: ReasoningProps): React.JSX.Element;
