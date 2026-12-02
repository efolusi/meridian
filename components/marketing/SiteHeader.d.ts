/** What a header or footer passes to a `linkComponent`: the props of an `<a>`. A router's `Link` (Next.js `next/link`, React Router `Link`) takes them and renders the `<a>`. */
export interface SiteLinkProps {
  href: string;
  className?: string;
  children?: React.ReactNode;
  'aria-label'?: string;
  'aria-current'?: 'page';
  target?: string;
  rel?: string;
}
export interface SiteHeaderLink {
  label: React.ReactNode;
  /** Only https, http, mailto, tel and a relative path are used (any letter case, spaces around are trimmed); any other scheme, such as `javascript:` or `data:`, draws the link without an address. */
  href: string;
  /** Marks the page you are on (aria-current="page"). */
  current?: boolean;
}
export interface SiteHeaderProps extends React.HTMLAttributes<HTMLElement> {
  /** The logo and name. Give `brandLabel` when the brand is an image only. */
  brand: React.ReactNode;
  /** Where the brand goes. Only https, http, mailto and a relative path are used (any letter case, spaces around are trimmed); any other scheme, such as `javascript:` or `data:`, falls back to the default. @default '/' */
  brandHref?: string;
  brandLabel?: string;
  /** Primary links. Each needs a real destination. */
  links?: SiteHeaderLink[];
  /** The product's own controls: account entry and the main call to action. In the bar they sit as given; a `ThemeToggle` or a `LanguageSwitch` found here is drawn in the settings group of the phone menu as its own slot would be (the slot wins when both are given); in the phone menu the buttons are full width and large, and the one that comes last here (the primary) is on top. Rendered twice (the bar and the phone menu; one is hidden), so put no `id` inside and keep any state outside. */
  actions?: React.ReactNode;
  /** The language slot, before `themeToggle` and `actions`: give it a `LanguageSwitch`. In the phone menu it sits in the labelled settings group. Rendered twice like `actions`. */
  languageSwitch?: React.ReactNode;
  /** The theme slot, after `languageSwitch`: give it a `ThemeToggle`. In the phone menu it sits in the labelled settings group, beside its label. Rendered twice like `actions`. */
  themeToggle?: React.ReactNode;
  /** The component that draws the brand link and the navigation links, in the bar and in the phone menu: pass your router's `Link` so a client-routed site keeps client navigation. Without it they are plain `<a>` elements. The skip link and the `languageSwitch` stay plain `<a>`: a hash jump and a language change need no router. @default 'a' */
  linkComponent?: React.ElementType<SiteLinkProps>;
  /** Language of the built-in labels. @default 'en' */
  lang?: 'en' | 'id';
  /** Built-in labels: the menu button (`menu`, and `close` while it is open), the skip link, the bar's nav name, and the phone menu's settings group (`settings`, `language`, `theme`). */
  labels?: Partial<Record<'menu' | 'close' | 'skip' | 'nav' | 'settings' | 'language' | 'theme', string>>;
  /** Target of the skip link, the id of the page's <main>. @default '#main' */
  skipHref?: string;
}
/** A sticky marketing header with a skip link, primary links, language, theme and actions slots, and a phone menu that lies over the page (a tap on the scrim, Escape, the close button or choosing a link closes it). */
export declare const SiteHeader: React.ForwardRefExoticComponent<SiteHeaderProps & React.RefAttributes<HTMLElement>>;
