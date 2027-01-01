import type { IconSource } from '../icons/Icon.jsx';
export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Left out, the address decides: http or https on another host opens a new tab (`rel="noopener"`, and "(opens in a new tab)" or "(membuka di tab baru)" for a screen reader); the same host, a relative path, an anchor, `mailto:`, `tel:`, a `download` link and the sign-in at my.efolusi.com stay in the tab. `true` opens a new tab and draws a trailing ↗; `false` stays. @default decided from `href` */
  external?: boolean;
  /** Leading Lucide icon */
  icon?: IconSource;
  /** 'quiet' is secondary text, plain at rest and underlined on hover and focus: for navigation and footers, never running text; 'plain' has no look of its own, for a link another part styles, such as `<Button asChild>` @default 'default' */
  variant?: 'default' | 'quiet' | 'plain';
  /** Semibold + trailing → for standalone CTAs */
  standalone?: boolean;
  /** Your router's `Link`, for a link inside the site, so it keeps client navigation. A link that opens a new tab is always a plain `<a>`. @default 'a' */
  linkComponent?: React.ElementType;
  children?: React.ReactNode;
}
export declare const Link: React.ForwardRefExoticComponent<LinkProps & React.RefAttributes<HTMLAnchorElement>>;
