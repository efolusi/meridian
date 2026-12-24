export type PromptComposerLabel = 'attach' | 'voice' | 'stop' | 'send';
export interface PromptComposerProps {
  /** Controlled text */
  value?: string;
  defaultValue?: string;
  onChange?: (text: string, e: React.ChangeEvent) => void;
  /** Enter sends (Shift+Enter = newline) */
  onSend?: (text: string) => void;
  /** Attach button; omit and the button is not rendered */
  onAttach?: (e: React.MouseEvent) => void;
  /** Voice-input button; omit and the button is not rendered */
  onVoice?: (e: React.MouseEvent) => void;
  /** Swaps send for a stop button while a response streams */
  busy?: boolean;
  /** Called by the stop button when `busy` */
  onStop?: (e: React.MouseEvent) => void;
  /** @default 'Ask the agent anything…' ('Tanyakan apa saja kepada agen…' with `lang="id"`) */
  placeholder?: string;
  /** Accessible name for the textarea (not the wrapper). @default placeholder */
  'aria-label'?: string;
  /** Id of a visible label for the textarea; overrides aria-label */
  'aria-labelledby'?: string;
  /** @default 2 */
  rows?: number;
  disabled?: boolean;
  /** FileTile chips shown above the input */
  attachments?: React.ReactNode;
  /** Muted hint left of the send button */
  hint?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<PromptComposerLabel, string>>;
}
export declare const PromptComposer: React.ForwardRefExoticComponent<PromptComposerProps & React.RefAttributes<HTMLDivElement>>;
