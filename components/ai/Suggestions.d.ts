import type { IconSource } from '../icons/Icon.jsx';
export interface SuggestionItem { label: string; /** Icon: a glyph or a Lucide name */ icon?: IconSource; }
export interface SuggestionsProps {
  /** Strings or { label, icon } */
  items: Array<string | SuggestionItem>;
  /** Fires with the picked label */
  onSelect?: (label: string, index: number) => void;
  style?: React.CSSProperties;
  className?: string;
}
export declare function Suggestions(props: SuggestionsProps): React.JSX.Element;
