import type { IconSource } from '../icons/Icon.jsx';
export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon: a glyph or a Lucide name */
  icon: IconSource;
  /** Accessible label (required; rendered as aria-label + title) */
  label: string;
  /** @default 'quiet' */
  variant?: 'quiet' | 'outline' | 'solid';
  /** @default 'md' */
  size?: 'sm' | 'md' | 'lg';
}
export declare const IconButton: React.ForwardRefExoticComponent<IconButtonProps & React.RefAttributes<HTMLButtonElement>>;
