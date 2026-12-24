export interface AgentRunStep {
  id?: string;
  title: React.ReactNode;
  /** Supporting line: text or nodes */
  detail?: React.ReactNode;
  /** Collapsible panel (ToolCall, Diff…) behind a "Show detail" toggle */
  children?: React.ReactNode;
  /** Open the panel initially */
  defaultOpen?: boolean;
  /** @default 'pending' */
  status?: 'done' | 'active' | 'pending' | 'error';
  /** Mono timestamp on the right */
  time?: string;
}
export type AgentRunLabel = 'showDetail' | 'hideDetail';
export interface AgentRunProps {
  steps: AgentRunStep[];
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<AgentRunLabel, string>>;
}
export declare function AgentRun(props: AgentRunProps): React.JSX.Element;
