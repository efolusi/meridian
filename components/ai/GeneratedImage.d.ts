import type { IconSource } from '../icons/Icon.jsx';
export interface GeneratedImageAction {
  icon: IconSource;
  label: string;
  onClick?: () => void;
}
export type GeneratedImageLabel = 'queued' | 'generating' | 'failed' | 'retry';
export interface GeneratedImageProps {
  /** 'queued' | 'busy' | 'complete' | 'danger' */
  /** @default 'complete' */
  status?: 'queued' | 'busy' | 'complete' | 'danger';
  src?: string;
  alt?: string;
  /** Prompt shown top-left over the image */
  prompt?: string;
  /** 'square' | 'video' | 'portrait' */
  aspect?: 'square' | 'video' | 'portrait';
  error?: React.ReactNode;
  onRetry?: () => void;
  /** Hover actions, top-right (e.g. download) */
  actions?: GeneratedImageAction[];
  style?: React.CSSProperties;
  className?: string;
  /** Language of the built-in words: `en` or `id` (`id-ID` reads `id`); another language uses the English words. @default 'en' */
  lang?: string;
  /** Replace built-in words by key; a key left out keeps the word of `lang`. */
  labels?: Partial<Record<GeneratedImageLabel, string>>;
}
export declare function GeneratedImage(props: GeneratedImageProps): React.JSX.Element;
