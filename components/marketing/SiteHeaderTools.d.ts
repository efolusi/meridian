import type { SiteLinkProps } from './SiteHeader.jsx';
/** The language the button switches to. */
export interface SiteHeaderLanguage {
  /** The code of the language this button switches to (`id`, `en`). Shown in capitals beside the globe, and set as `lang` and `hreflang`. */
  code: string;
  /** The same page in that language. Only https, http, mailto and a relative path are used; any other scheme draws the button without an address. */
  href: string;
  /** The language spelled in itself: the tooltip, and the accessible name after the visible code (`ID, Bahasa Indonesia`). Known for `en` (English) and `id` (Bahasa Indonesia); another code falls back to Intl, then to the code. */
  name?: string;
}
/** An action of the header: the account action or the primary action. */
export interface SiteHeaderAction {
  label: React.ReactNode;
  /** Only https, http, mailto, tel and a relative path are used. */
  href: string;
  /** The icon before the label, a Meridian icon name (such as `'code'` or `'log-in'`) or glyph, or `null` for none. @default the download icon on the primary action, none on the account action */
  icon?: string | { name: string; svg: string } | null;
  /** Left out, the address decides: another site opens a new tab and says so to a screen reader. `true` opens a new tab, `false` stays in the tab (a sign-in flow that returns). @default decided from `href` */
  external?: boolean;
}
/** The header tools as data. The theme button needs no data: it is always drawn. */
export interface SiteHeaderToolsData {
  /** The language button: a globe and the code of the language it switches to. Leave it out on a site in one language. */
  language?: SiteHeaderLanguage;
  /** The address of the site's repository: an icon-only GitHub button that opens a new tab. Leave it out when the site has no repository. */
  github?: string;
  /** An account action, such as Sign in: a large secondary button just before the primary action. Optional, and independent of `github` (a site without a repository may still have one). */
  account?: SiteHeaderAction;
  /** The site's one primary action, a large button. */
  primary?: SiteHeaderAction;
}
export interface SiteHeaderToolsProps extends SiteHeaderToolsData, React.HTMLAttributes<HTMLDivElement> {
  /** Language of the theme button's labels. @default 'en' */
  lang?: 'en' | 'id';
  /** Your router's `Link`, for the account and the primary action. @default 'a' */
  linkComponent?: React.ElementType<SiteLinkProps>;
}
/** The header tools of every Efolusi site, in one order: a boxed language button (globe and the code it switches to; the language's full name as tooltip and, after the code, as accessible name), a boxed theme button (its tooltip names the action), an icon-only boxed GitHub button (tooltip "GitHub", named "GitHub (opens in a new tab)"), an optional account action (secondary) and the primary action. Every control is 44px high. `SiteHeader` draws it from its `tools`; use it alone only in a header that is not a `SiteHeader`. */
export declare const SiteHeaderTools: React.ForwardRefExoticComponent<
  SiteHeaderToolsProps & React.RefAttributes<HTMLDivElement>
>;
