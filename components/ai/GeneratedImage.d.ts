import type { IconSource } from '../icons/Icon.jsx';
export interface GeneratedImageAction {
  icon: IconSource;
  label: string;
  onClick?: () => void;
}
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
}
export declare function GeneratedImage(props: GeneratedImageProps): React.JSX.Element;
