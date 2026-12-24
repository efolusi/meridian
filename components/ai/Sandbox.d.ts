import type { IconSource } from '../icons/Icon.jsx';
export interface SandboxTab {
  id: string;
  label: string;
  icon?: IconSource;
  content: React.ReactNode;
}
export type SandboxLabel = 'busy' | 'success' | 'danger';
export interface SandboxProps {
  /** Command or filename, mono */
  title: React.ReactNode;
  /** 'busy' | 'success' | 'danger' */
  /** @default 'success' */
  status?: 'busy' | 'success' | 'danger';
  /** Right-side meta, e.g. duration */
  meta?: React.ReactNode;
  tabs: SandboxTab[];
  defaultOpen?: boolean;
  defaultTab?: string;
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<SandboxLabel, string>>;
}
export declare function Sandbox(props: SandboxProps): React.JSX.Element;
