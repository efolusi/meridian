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
  /** A glyph or icon name drawn plain in the ink of the text on a neutral square, or an image with its alt text drawn as it is. With `tile="list"` a glyph replaces the state glyph. Brand glyphs such as `linkedin`, `x-brand` and `github-brand` are drawn plain like any glyph. */
  mark?: IconSource | IntegrationImageMark;
  /** A line of code under the name, in the monospace face, such as the command that runs it. The search reads it too, folded like the name. */
  code?: string;
  /** `soon` shows "Coming soon" in words (in the grid's `lang`); the item keeps its place and is never faded. @default 'available' */
  state?: 'available' | 'soon';
  /** `dashed` draws the tile's edge dashed: for a tile that stands for more than one thing, such as "More job boards". */
  edge?: 'dashed';
  /** Makes the whole item one link, such as its docs page. An address on another site opens a new tab and says so to a screen reader. */
  href?: string;
  /** Overrules that decision: `true` opens a new tab, `false` stays in the tab. @default decided from `href` */
  external?: boolean;
}

export interface IntegrationGroup {
  id: string;
  /** The heading and the filter label of the group. @default id */
  label?: string;
  /** A glyph beside the heading (`groupStyle="label"`) or on the card's disc (`groupStyle="card"`). */
  icon?: IconSource;
  /** One line on what the group holds, under the card's heading (`groupStyle="card"`). */
  description?: React.ReactNode;
  /** Tracks of the grid the group takes with `arrange="side"`, and the columns of its own list. @default columns */
  span?: number;
  /** Tracks each item of this group takes. @default the grid's itemSpan, 1 */
  itemSpan?: number;
  /** The card's fill, from the `--tone-*` tokens (`groupStyle="card"`): `cocoa` and `copper` are dark, `sand` and `olive` light. Without it the card is the card surface. */
  tone?: 'cocoa' | 'copper' | 'sand' | 'olive';
  /** Ends the group with an "And many more" row marked Coming soon. */
  more?: boolean;
}

/** The parts of the filter bar. `filter={true}` is the search field, the group buttons with their tallies, and the count. */
export interface IntegrationFilter {
  /** @default true */
  search?: boolean;
  /** One button per group. @default true */
  groups?: boolean;
  /** "Available now" and "Coming soon" buttons after All. @default false */
  states?: boolean;
  /** The number of matches on each button. @default true */
  tallies?: boolean;
  /** The visible "Showing x of y" line; the polite announcement stays. @default true */
  count?: boolean;
  /** The visible legend of the buttons; `false` keeps it for screen readers only. @default true */
  legend?: boolean;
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
  | 'other'
  | 'available'
  | 'availableNow'
  | 'soon'
  | 'count.one'
  | 'count.other'
  | 'more'
  | 'placeholder';

export interface IntegrationGridProps extends React.HTMLAttributes<HTMLDivElement> {
  items: IntegrationItem[];
  /** The order and names of the groups. Groups that items use and this list leaves out follow, in order of first use. */
  groups?: IntegrationGroup[];
  /** Accessible name of the filter (a search landmark), and of the list when there are no groups. */
  label: string;
  /** Draws the filter: a search field, the group buttons when there are two groups or more, and the count; an object picks the parts. Without JavaScript the filter is hidden and every item shows. @default true */
  filter?: boolean | IntegrationFilter;
  /** Tracks across from 64rem of width: the list's columns, or with `arrange="side"` the grid the groups share. Narrower, items flow at their least width. Without it the list fills 15rem tracks. 1 to 12. */
  columns?: number;
  /** `side` sets groups side by side on the `columns` grid, each taking its `span`; `stack` sets each under the last. @default 'stack' */
  arrange?: 'stack' | 'side';
  /** `heading` is a display heading over each group; `label` a small label with the group's icon; `card` a card with its icon, its count and its description. @default 'heading' */
  groupStyle?: 'heading' | 'label' | 'card';
  /** `row` puts the mark beside the words; `stack` puts it on top (name, badge, note under it); `list` is a row with no box: the state glyph, the name, the code line and the badge at the end. @default 'row' */
  tile?: 'row' | 'stack' | 'list';
  /** Tracks each item takes, for every group that sets none. @default 1 */
  itemSpan?: number;
  /** `both` gives an available item an "Available" badge too. @default 'soon' */
  states?: 'soon' | 'both';
  /** Gives an available tile the success ground and edge. @default false */
  tint?: boolean;
  /** Draws a glyph in each state badge: a clock in Coming soon on the sunken ground, a check in Available. @default false */
  badgeIcons?: boolean;
  /** Shows on each card how many of its items are available ("13 available"), or Coming soon when none is. @default false */
  groupCount?: boolean;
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
