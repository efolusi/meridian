import type { IconSource } from '../icons/Icon.jsx';
export interface TabBarItem {
  id: string;
  label: React.ReactNode;
  /** Only https, http, mailto and a relative path are used (any letter case, spaces around are trimmed); any other scheme, such as `javascript:`, `data:` or `tel:`, draws the item without an address. */
  href: string;
  /** Icon: a glyph or a Lucide name */
  icon?: IconSource;
}
export interface TabBarProps extends React.HTMLAttributes<HTMLElement> {
  /** Three to five destinations */
  items: TabBarItem[];
  /** Id of the current destination; it gets aria-current="page" */
  value?: string;
  /** Names the navigation for screen readers; defaults to the built-in label */
  'aria-label'?: string;
  /** Language of the built-in label */
  lang?: 'en' | 'id';
  /** Override the built-in label: { nav } */
  labels?: { nav?: string };
}
export declare function TabBar(props: TabBarProps): React.JSX.Element;
