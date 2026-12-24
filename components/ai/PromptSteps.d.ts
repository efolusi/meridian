export interface PromptStep {
  /** Answer key */
  name: string;
  question: React.ReactNode;
  options: string[];
  /** true, or a placeholder string, adds an "Other" free-text row */
  other?: boolean | string;
}
export type PromptStepsLabel = 'other' | 'back' | 'step' | 'keys';
export interface PromptStepsProps {
  steps: PromptStep[];
  defaultValues?: Record<string, string>;
  onAnswer?: (value: string, ctx: { name: string; stepIndex: number; totalSteps: number }) => void;
  onComplete?: (answers: Record<string, string>) => void;
  onDismiss?: () => void;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<PromptStepsLabel, string>>;
}
export declare function PromptSteps(props: PromptStepsProps): React.JSX.Element;
