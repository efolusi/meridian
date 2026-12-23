import type { IconSource } from '../icons/Icon.jsx';
export interface ButtonTileProps {
  /** Icon: a glyph or a Lucide name */
  icon?: IconSource;
  title: React.ReactNode;
  description?: React.ReactNode;
  selected?: boolean;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  style?: React.CSSProperties;
  className?: string;
}
export declare function ButtonTile(props: ButtonTileProps): React.JSX.Element;

export interface ButtonTileGroupProps {
  /** @default 3 */
  columns?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}
export declare function ButtonTileGroup(props: ButtonTileGroupProps): React.JSX.Element;
