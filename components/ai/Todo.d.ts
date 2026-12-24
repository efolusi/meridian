export interface TodoItem {
  label: React.ReactNode;
  /** 'pending' | 'progress' | 'done' */
  status?: 'pending' | 'progress' | 'done';
}
export interface TodoProps {
  title?: string;
  items: TodoItem[];
  defaultOpen?: boolean;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
}
export declare function Todo(props: TodoProps): React.JSX.Element;
