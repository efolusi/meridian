export interface WebPreviewLog {
  /** 'log' | 'info' | 'warning' | 'danger' */
  level?: 'log' | 'info' | 'warning' | 'danger';
  text: React.ReactNode;
}
export type WebPreviewLabel = 'reload' | 'address' | 'desktop' | 'tablet' | 'mobile' | 'console' | 'open' | 'frame' | 'empty' | 'noLogs';
export interface WebPreviewProps {
  /** Current address. A changed prop is adopted (parent-driven navigation); user edits in the address bar still work between changes. */
  url?: string;
  /** Stage height in px. Default 340 */
  height?: number;
  /** Console entries; error count badges the toggle */
  logs?: WebPreviewLog[];
  /** Console starts open */
  defaultOpen?: boolean;
  /** Rendered instead of an iframe (mock content) */
  children?: React.ReactNode;
  onUrlChange?: (url: string) => void;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<WebPreviewLabel, string>>;
}
export declare function WebPreview(props: WebPreviewProps): React.JSX.Element;
