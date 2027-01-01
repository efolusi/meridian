import type { SiteHeaderToolsData } from './SiteHeaderTools.jsx';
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
  /** Where a link that leaves the site goes, such as `'GitHub'`. The visible text stays and the accessible name adds the place, before the words for the new tab: "Docs, on GitHub (opens in a new tab)" ("Dokumentasi, di GitHub (membuka di tab baru)" with `lang="id"`). */
  offsite?: string;
  /** Left out, the address decides: another site opens a new tab and says so to a screen reader. `true` opens a new tab, `false` stays in the tab (a sign-in flow that returns). @default decided from `href` */
  external?: boolean;
}
export interface SiteHeaderProps extends React.HTMLAttributes<HTMLElement> {
  /** The logo and name. Give `brandLabel` when the brand is an image only. */
  brand: React.ReactNode;
  /** Where the brand goes. Only https, http, mailto and a relative path are used (any letter case, spaces around are trimmed); any other scheme, such as `javascript:` or `data:`, falls back to the default. @default '/' */
  brandHref?: string;
  brandLabel?: string;
  /** Primary links. Each needs a real destination. */
  links?: SiteHeaderLink[];
  /** The header tools, as data: the language button, the theme button, GitHub, an account action and the one primary action, always in that order and at one size (`SiteHeaderTools`). The theme button is always drawn. At the fold (859px, or `fold`) and below, the tools leave the bar and the phone menu shows the links, then the primary action and under it the account action as full-width buttons, then the language, theme and GitHub buttons in one row. @default {} */
  tools?: SiteHeaderToolsData;
  /** The width in px at and below which the phone bar shows: your live site's switch width. 859 (Cops, Zoyya, Serv) is in the component; 868 (Toolips), 872 (Cuwan), 899 (Komando), 911 (Kongkow) and 1080 (Trady) each need `site-header-folds/<N>.css` linked beside the page's styles. No `<style>` element is rendered, so a strict style-src holds. Another value falls back to 859 with a warning. @default 859 */
  fold?: 859 | 868 | 872 | 899 | 911 | 1080;
  /** The component that draws the brand link and the navigation links, in the bar and in the phone menu: pass your router's `Link` so a client-routed site keeps client navigation. Without it they are plain `<a>` elements. It also draws the account and the primary action of `tools`. The skip link, the language button and GitHub stay plain `<a>`: a hash jump, a language change and an outside address need no router. So does every link that opens a new tab. @default 'a' */
  linkComponent?: React.ElementType<SiteLinkProps>;
  /** Language of the built-in labels. @default 'en' */
  lang?: 'en' | 'id';
  /** Built-in labels: the menu button (`menu`, "Menu" in both languages; the name does not change when the menu opens, `aria-expanded` says it), the skip link, the bar's nav name (`nav`), the phone menu's nav name (`panel`) and the word before an off-site place (`on`). */
  labels?: Partial<Record<'menu' | 'skip' | 'nav' | 'panel' | 'on', string>>;
  /** Target of the skip link, the id of the page's <main>. @default '#main' */
  skipHref?: string;
}
/** A sticky marketing header with a skip link, primary links, the header tools (language, theme, GitHub, primary action) and a phone menu that lies over the page (a tap on the scrim, Escape, the close button or choosing a link closes it). */
export declare const SiteHeader: React.ForwardRefExoticComponent<SiteHeaderProps & React.RefAttributes<HTMLElement>>;
