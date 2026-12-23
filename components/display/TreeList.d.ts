import type { IconSource } from '../icons/Icon.jsx';
export interface TreeNode {
  id: string;
  label: React.ReactNode;
  /** Icon: a glyph or a Lucide name */
  icon?: IconSource;
  /** Right-aligned mono count */
  count?: number;
  children?: TreeNode[];
}
export interface TreeListProps {
  nodes: TreeNode[];
  /** Controlled selected id */
  value?: string;
  /** Fires with the clicked row's id and node */
  onChange?: (id: string, node: TreeNode) => void;
  /** Branch ids open initially (default: all top-level) */
  defaultOpen?: string[];
  style?: React.CSSProperties;
  className?: string;
}
export declare function TreeList(props: TreeListProps): React.JSX.Element;
