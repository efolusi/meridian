export interface ConsoleEntry {
  /** 'log' | 'info' | 'warning' | 'danger' | 'debug' */
  level?: 'log' | 'info' | 'warning' | 'danger' | 'debug';
  time?: string;
  text: React.ReactNode;
  /** Collapsible stack trace */
  stack?: string;
  /** Right-aligned origin, e.g. 'app.js:12' */
  source?: string;
}
export type ConsoleLabel = 'entries.one' | 'entries.other' | 'latest';
export interface ConsoleProps {
  /** Heading, also the accessible name of the log @default 'Console' ('Konsol' with `lang="id"`) */
  title?: string;
  entries: ConsoleEntry[];
  /** Viewport height in px. Default 240 */
  height?: number;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<ConsoleLabel, string>>;
}
export declare function Console(props: ConsoleProps): React.JSX.Element;
