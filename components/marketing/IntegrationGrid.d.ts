import type { IconSource } from '../icons/Icon.jsx';

/** A logo or picture as the mark. `alt` is required: pass `''` when the name beside it says everything the picture says. */
export interface IntegrationImageMark {
  src: string;
  alt: string;
}

export interface IntegrationItem {
  /** Stable key. Defaults to the group and the name. */
  id?: string;
  /** The tool or integration, as people know it. Searched by the filter. */
  name: string;
  /** One line on what it does with the product. Searched by the filter. */
  note?: string;
  /** The `id` of its group. Items without one share a group named "Other". */
  group?: string;
  /** A glyph or icon name drawn plain in the ink of the text on a neutral square, or an image with its alt text drawn as it is. Pass a mark only where you may: Meridian ships no LinkedIn mark; give such an item a neutral glyph such as `briefcase`. */
  mark?: IconSource | IntegrationImageMark;
  /** `soon` shows "Coming soon" in words (in the grid's `lang`) and a dashed edge; the item keeps its place. @default 'available' */
  state?: 'available' | 'soon';
  /** Makes the whole item one link, such as its docs page. */
  href?: string;
}

export interface IntegrationGroup {
  id: string;
  /** The heading and the filter label of the group. @default id */
  label?: string;
}

export type IntegrationGridLabel =
  | 'search'
  | 'groups'
  | 'all'
  | 'shown'
  | 'none'
  | 'noneInGroup'
  | 'reset'
  | 'empty'
  | 'other';

export interface IntegrationGridProps extends React.HTMLAttributes<HTMLDivElement> {
  items: IntegrationItem[];
  /** The order and names of the groups. Groups that items use and this list leaves out follow, in order of first use. */
  groups?: IntegrationGroup[];
  /** Accessible name of the filter (a search landmark), and of the list when there are no groups. */
  label: string;
  /** Draws the filter: a search field, the group buttons when there are two groups or more, and the count. Without JavaScript the filter is hidden and every item shows. @default true */
  filter?: boolean;
  /** Language of the built-in words and the number format. `en` and `id` have words; another language uses the English words. @default 'en' */
  lang?: string;
  /** Override the built-in words. `shown` takes `{shown}` and `{total}`, `none` takes `{query}`. */
  labels?: Partial<Record<IntegrationGridLabel, string>>;
  /** Heading element of each group. @default 'h3' */
  as?: 'h2' | 'h3' | 'h4';
}

/** Every tool or integration of a product, each with its mark, its name and its state, filterable by group and by text. */
export declare const IntegrationGrid: React.ForwardRefExoticComponent<
  IntegrationGridProps & React.RefAttributes<HTMLDivElement>
>;
