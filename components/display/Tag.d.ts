import type { IconSource } from '../icons/Icon.jsx';
export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Icon: a glyph or a Lucide name, leading */
  icon?: IconSource;
  /** Shows a remove ✕ button */
  onRemove?: (e: React.MouseEvent) => void;
  onClick?: (e: React.MouseEvent) => void;
  children?: React.ReactNode;
}
export declare function Tag(props: TagProps): React.JSX.Element;
