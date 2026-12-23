import type { IconSource } from '../icons/Icon.jsx';
export interface SelectionAction {
  id: string;
  label: string;
  icon?: IconSource;
}
export interface SelectionQuoteProps {
  /** The selectable content */
  children: React.ReactNode;
  /** Toolbar buttons. Default: one "Quote" action */
  actions?: SelectionAction[];
  onAction?: (id: string, text: string) => void;
  style?: React.CSSProperties;
  className?: string;
}
export declare function SelectionQuote(props: SelectionQuoteProps): React.JSX.Element;
