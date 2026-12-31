import type { IconSource } from '../icons/Icon.jsx';
export interface SideNavItem { id: string; label: React.ReactNode; icon: IconSource; badge?: React.ReactNode;
  /** Where the row goes: it is then a real `<a>` with the look, states and focus ring of the button row (middle press, open in a new tab and copy address work). Only https, http, mailto, tel and a relative path are used (any letter case, spaces around are trimmed); any other scheme, such as `javascript:` or `data:`, draws the row disabled, without an address. */
  href?: string; }
export interface SideNavGroup { /** Uppercase group heading (omit for main nav) */ label?: string; items: SideNavItem[]; }
/** One choice of a `choice` row. */
export interface SideNavChoiceOption {
  value: string;
  label: string;
  /** The language of the label, when it differs from the page (for example 'id' on a language pill). */
  lang?: string;
}
/** A row of the account menu, declared as data. `kind` picks the row. */
export type SideNavAccountRow =
  /** A quiet line of text (the account email). Not a row to press: no role, no ground, cut with an ellipsis. */
  | { kind: 'text'; id?: string; label: string }
  /** The Theme row: a label with a Light pill and a Dark pill, on Meridian's own theme contract. There is no System choice. Words come from `lang` and `labels`. */
  | { kind: 'theme'; id?: string; /** Replaces the row label (the default is `labels.theme`). */ label?: string; /** Told the new theme after Meridian has switched it and stored the choice. */ onChange?: (theme: 'light' | 'dark') => void }
  /** A row with a label on the left and two or more pills on the right (for example Language). The product owns the value: pass the current one and change it in `onChange`. A pick keeps the menu open. */
  | { kind: 'choice'; id: string; label: string; /** An icon (a glyph or a Meridian name) drawn before the label. */ icon?: IconSource; value: string; options: SideNavChoiceOption[]; /** Called with the picked value; not called for the one already checked. */ onChange?: (value: string) => void }
  /** A real `<a>` row (middle press and copy address work). The menu closes when it is pressed. */
  | { kind: 'link'; id: string; label: string; icon?: IconSource; /** Only https, http, mailto, tel and a relative path are used (any letter case, spaces around are trimmed); any other scheme, such as `javascript:` or `data:`, draws the row disabled, without an address. */ href: string; /** Opens a new tab (`rel="noopener noreferrer"`), draws the external-link icon and adds the words of `labels.newTab` for a screen reader. */ external?: boolean }
  /** A line between groups. Meridian adds none of its own to a menu with `account.items`. */
  | { kind: 'divider'; id?: string };
export interface SideNavAccount {
  /** Display name. Without it the card shows the email on the first line only. */
  name?: string | null;
  email: string;
  /** Profile picture URL. Initials show when it is missing or fails to load. */
  image?: string | null;
  /** The rows of the account menu, in order, as data. When given, they replace the built-in Theme group; `menuItems` and `onSignOut` still follow them (Sign out last), and no divider is added for you: put `{ kind: 'divider' }` where you want one. Leave it out and the menu is the built-in one: Theme (Light and Dark radios, which close the menu), `menuItems`, Sign out. */
  items?: SideNavAccountRow[];
}
export interface SideNavMenuItem {
  id: string;
  label: React.ReactNode;
  /** An icon (a glyph or a Meridian name) drawn before the label. */
  icon?: IconSource;
  /** Where the row goes: it is then a real `<a>` (see `DropdownMenuItem`). */
  href?: string;
  /** Called when the item is chosen; the menu then closes. */
  onSelect?: (event: React.SyntheticEvent) => void;
}
export interface SideNavLabels {
  /** The screen-reader words after the brand in the brand link (`brandHref`); they follow the brand name after a comma. @default 'to the home page' ('ke beranda' with lang="id") */
  home?: string;
  /** The heading of the theme group in the account menu. @default 'Theme' ('Tema' with lang="id") */
  theme?: string;
  /** The radio for the light theme. The menu has no System radio: the theme contract is light and dark only (MD47). @default 'Light' ('Terang') */
  light?: string;
  /** The radio for the dark theme. @default 'Dark' ('Gelap') */
  dark?: string;
  /** The screen-reader words after a link that opens a new tab; they follow the link's label after a comma. @default 'opens in a new tab' ('membuka di tab baru') */
  newTab?: string;
  /** The sign-out item. @default 'Sign out' ('Keluar') */
  signOut?: string;
  /** The label and tooltip of the rail button while the rail is open. @default 'Collapse sidebar' ('Ciutkan sidebar') */
  collapse?: string;
  /** The label and tooltip of the rail button while the rail is collapsed. @default 'Expand sidebar' ('Perluas sidebar') */
  expand?: string;
}
export interface SideNavProps {
  /** @default 'Meridian' */
  brand?: string;
  /** An optional tag next to the brand (for example 'Console'). None by default: the head holds the brand and the collapse button only. It is hidden while the rail is collapsed. */
  brandBadge?: React.ReactNode;
  /** Where the brand goes when pressed: the logo, the mark and the name become one real `<a href>` (middle press and copy address work; no `target`, so it opens in the same tab). Its accessible name is the brand, then the words of `labels.home` after a comma (an `aria-label` that starts with the visible name). The badge and the collapse button stay outside it. None by default: without it the brand is not a link and the head is drawn as before. Use the product's home, or the company site. Only https, http, mailto and a relative path are drawn (any letter case, spaces around are trimmed); any other scheme, such as `javascript:` or `data:`, draws no link, as if the prop were not given. While the rail is collapsed the link has the tooltip of the other rows (its name). */
  brandHref?: string;
  logoSrc?: string;
  groups: SideNavGroup[];
  /** Active item id */
  value: string;
  /** Called with the id of the pressed row. For a row with an `href` it also gets the click event: call `event.preventDefault()` and navigate with your router, or do nothing and the browser follows the link. A press with Cmd, Ctrl, Shift or Alt opens the address elsewhere and does not call it. */
  onChange?: (id: string, event?: React.MouseEvent) => void;
  /** The icon rail, controlled: 72px wide, icons only, every label stays in the DOM as the accessible name. Leave it out to let the rail keep its own state (see `defaultCollapsed`). A controlled rail draws the head button only when `onCollapsedChange` is given. */
  collapsed?: boolean;
  /** The first state of an uncontrolled rail. A choice the viewer stored on this origin wins over it (read before the first paint). @default false */
  defaultCollapsed?: boolean;
  /** Called with the new state when the head button is pressed. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Draws the one icon button in the rail head (aria-expanded, aria-controls). It is never drawn on a phone (below 768px the rail lives in a drawer at full width, and an uncontrolled rail is never collapsed there). @default true */
  collapsible?: boolean;
  /** The localStorage key that remembers an uncontrolled rail per viewer. `null` stores nothing. @default 'efolusi-sidenav-collapsed' */
  storageKey?: string | null;
  /** The signed-in person. Draws the foot: one bordered `AccountCard` that is a button and opens the account menu above it. `account.items` declares the menu's rows. */
  account?: SideNavAccount;
  /** Product action rows of the account menu (for example Account settings, Admin console), after the Theme group (or after `account.items`) and before Sign out. */
  menuItems?: SideNavMenuItem[];
  /** Adds the Sign out item, last and set apart, and calls this when it is chosen. */
  onSignOut?: () => void;
  /** Language of the built-in words (the menu and the rail button). @default 'en' */
  lang?: 'en' | 'id';
  /** Override any built-in word. */
  labels?: SideNavLabels;
  style?: React.CSSProperties;
  className?: string;
}
/** The rail: head (brand and the collapse button), grouped nav, and the foot. The foot is the same on every front: one bordered account card, and nothing else at rest. Pressing it opens the account menu (Theme, your items, Sign out). It shows when `account` is given. */
export declare function SideNav(props: SideNavProps): React.JSX.Element;
