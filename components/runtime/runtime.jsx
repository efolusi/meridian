'use client';
// The helpers every component shares: CSS injection, ref plumbing, SSR-safe effects and a
// few small DOM guards. Lowercase exports only, so none of it joins the public namespace.
// It lives in components/ so the bundle, the npm build and the registry copy-in all take it
// the way they take a component file; a component imports it by relative path.
import React from 'react';
/**
 * Put a component's CSS in the document, inside the `meridian` cascade layer.
 *
 * THE LAYER IS THE POINT. This appends a <style> at runtime, so it always
 * lands after whatever stylesheet the app shipped, and at equal specificity
 * later wins. Consumer applications otherwise have to double their selectors
 * (`.hide-sm.hide-sm`) because a one-class utility lost to
 * `.ef-badge { display: inline-flex }`, and Meridian restates radii and colours
 * to get its own back. A design system that has to be out-specified by its
 * consumers is not a foundation, it is a competitor.
 *
 * An unlayered rule beats a layered one no matter the order or the
 * specificity, so app CSS now wins by default and meridian is the floor it
 * stands on. Products can stop fighting; the workarounds above can go.
 *
 * Note this changes precedence for pages that shipped before it. Anywhere an
 * app rule accidentally collided with a component rule and lost, it now wins.
 * That is the intended direction, but it is a real change and worth looking at
 * a page or two after upgrading.
 *
 * Server-rendered apps can also import a static components.css (the registry's
 * `meridian-ssr-css` item), so the HTML is styled before hydration. That sheet
 * lists `<id>_<hash>` pairs in `--ef-css-static` on :root, the hash being
 * FNV-1a over the exact text each component passes here. This skips an id only
 * when the hash of `text` matches: an edited copy, or a component from another
 * release than the sheet, injects its own CSS as before, so the static sheet
 * can save work but never replace a component's CSS. The list is read once per
 * page: reading it per call would force a style recalculation after every
 * <style> this appends.
 */
let efStaticCss;
function efCssHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
export function injectEfCss(id, text) {
  if (typeof document === 'undefined' || document.getElementById(id)) return;
  if (!efStaticCss) {
    efStaticCss = new Map();
    const listed = getComputedStyle(document.documentElement).getPropertyValue('--ef-css-static').trim();
    for (const pair of listed ? listed.split(/\s+/) : []) {
      const at = pair.lastIndexOf('_');
      if (at > 0) efStaticCss.set(pair.slice(0, at), pair.slice(at + 1));
    }
  }
  const listedHash = efStaticCss.get(id);
  if (listedHash === true) return;
  if (listedHash !== undefined) {
    // Settle each id once: the hash runs on first render, not on every one.
    if (listedHash === efCssHash(text)) { efStaticCss.set(id, true); return; }
    efStaticCss.delete(id);
  }
  const s = document.createElement('style');
  s.id = id;
  s.textContent = `@layer meridian{${text}}`;
  document.head.appendChild(s);
}
/**
 * Format a number as a CSS percentage that survives server rendering.
 *
 * A bare `value + '%'` writes every digit JavaScript has: `1/3 * 100` becomes
 * `33.33333333333333%`. Browsers keep roughly six significant figures when they
 * parse an inline style, so the DOM reads back `33.3333%`, and React's
 * hydration check compares its own 16-digit string against the browser's
 * truncated one and reports a mismatch on every affected element. The bars in
 * Player, the fill in UsageMeter and the columns in BarChart all hit this.
 *
 * Rounding to three decimals stays well inside what the parser preserves and is
 * far below one pixel at any realistic size. Number-to-string drops trailing
 * zeros on its own, which matters: `33.300%` would be normalised to `33.3%` and
 * reintroduce the very mismatch this avoids.
 *
 * Lowercase, so it stays an internal helper rather than part of the public
 * namespace.
 */
export function cssPct(value) {
  return (Math.round(value * 1000) / 1000) + '%';
}
/**
 * A ref callback that sets CSS properties on the node through the CSSOM, so a runtime
 * value needs no style attribute (strict CSP drops those). null or undefined removes it.
 */
export function styleRef(values) {
  return (node) => {
    if (!node) return;
    for (const [name, value] of Object.entries(values)) {
      if (value == null || value === false) node.style.removeProperty(name);
      else node.style.setProperty(name, typeof value === 'number' ? `${value}px` : String(value));
    }
  };
}
/**
 * styleRef for values the component computes (a panel's position, a measured width)
 * under a style prop the caller passes: a property the caller's style already sets
 * is left to the caller, as `{ ...computed, ...style }` did when it was one attribute.
 * A caller shorthand covers its longhands: `inset` covers top, right, bottom and left, and
 * `flex` covers flex-basis.
 */
const SHORTHAND_COVERS = { inset: ['top', 'right', 'bottom', 'left'], flex: ['flex-basis'] };
export function styleRefUnder(values, style) {
  const own = {};
  const covered = new Set();
  for (const [shorthand, longhands] of Object.entries(SHORTHAND_COVERS)) {
    if (style?.[shorthand] != null) longhands.forEach(name => covered.add(name));
  }
  for (const [name, value] of Object.entries(values)) {
    const camel = name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (covered.has(name)) continue;
    if (style?.[camel] == null && style?.[name] == null) own[name] = value;
  }
  return styleRef(own);
}
/**
 * useLayoutEffect that is silent on the server.
 *
 * React warns when useLayoutEffect renders under renderToString; the effect
 * body is positioning work that only means anything with a DOM, so downgrading
 * to useEffect on the server is behaviour-identical. Lowercase: internal.
 */
export const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;
const LAZY_TYPE = Symbol.for('react.lazy');
/**
 * Whether `child` is an element of `Component`, for compound components that
 * sort their children (Select items, Resizable panels, ScrollArea bars).
 *
 * Children written in a Next.js Server Component reach a client component with
 * a lazy client reference as their type, not the function, so a plain
 * `child.type === Component` is false there. Unwrap the lazy first. While its
 * module is still loading, `_init` throws the module's promise, which suspends
 * exactly as rendering the lazy element would.
 */
export function isElementOfType(child, Component) {
  if (!React.isValidElement(child)) return false;
  let type = child.type;
  if (type && type.$$typeof === LAZY_TYPE && typeof type._init === 'function') type = type._init(type._payload);
  return type === Component;
}
const SAFE_SCHEMES = ['https', 'http', 'mailto'];
/**
 * The address a brand link may carry (`brandHref` of SideNav, SiteHeader and SiteFooter). React 18 renders a
 * `javascript:` or `data:` address raw, so one helper decides for all three. It keeps https, http, mailto and a
 * relative path (no scheme), in any letter case, and returns the address without the spaces around it. For any other
 * scheme, an empty value or a value that is not a string it returns undefined and the caller draws no such link.
 * A browser drops tabs and line breaks inside a scheme (`jav\tascript:`), so the check drops them too.
 * `{ tel: true }` also keeps `tel:`, for a link where a phone number makes sense.
 * Lowercase: internal.
 */
export function safeHref(value, { tel = false } = {}) {
  if (typeof value !== 'string') return undefined;
  let start = 0;
  let end = value.length;
  while (start < end && value.charCodeAt(start) <= 32) start += 1;
  while (end > start && value.charCodeAt(end - 1) <= 32) end -= 1;
  const href = value.slice(start, end);
  if (!href) return undefined;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(href.replace(/[\t\n\r]/g, ''));
  if (scheme && !SAFE_SCHEMES.includes(scheme[1].toLowerCase()) && !(tel && scheme[1].toLowerCase() === 'tel')) return undefined;
  return href;
}
/** The item a menu opens on: the first checked one (a checkbox or radio item), else the first. Lowercase: internal. */
export function openingItem(items) {
  return items.find((item) => item.getAttribute('aria-checked') === 'true') ?? items[0];
}
/**
 * True when the browser opens the link of this press elsewhere (Cmd, Ctrl, Shift or Alt, or the middle button). The page stays as it is, so a
 * link row then calls neither `onSelect` nor `onChange`: a router that cancels the press there would cancel the new tab. Lowercase: internal.
 */
export function opensElsewhere(event) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button === 1;
}
/**
 * The attributes of a menu row that is a link (`href` on DropdownMenuItem and ContextMenuItem). Enter follows an anchor by itself; Space is
 * added, so the row answers like every other menu row. An `<a>` has no `disabled`: a disabled row, and one whose address `safeHref`
 * refused, has no href and says aria-disabled, and `dead` tells the row to skip it. Lowercase: internal.
 */
export function menuLink({ href, target, rel, onKeyDown, 'aria-disabled': ariaDisabled }, disabled) {
  const address = disabled ? undefined : safeHref(href, { tel: true });
  const dead = address === undefined;
  return {
    dead,
    link: {
      href: address,
      rel: target === '_blank' && rel === undefined ? 'noopener' : rel,
      'aria-disabled': dead || ariaDisabled,
      onKeyDown: (event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.key !== ' ') return;
        event.preventDefault();
        event.currentTarget.click();
      },
    },
  };
}
/**
 * The CSS kill-switch cannot reach JS-driven motion — rAF count-ups and
 * scrollTo({behavior:'smooth'}) — so those call sites ask here. Lowercase: internal.
 */
export function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
/**
 * Keep an overlay mounted while its exit animation runs.
 *
 * `open` is the overlay's own state; `ref` is the outermost node it renders (a panel, or the dialog overlay that
 * holds the panel). Returns `present` (render the overlay) and `state` ("open" or "closed", for data-state). When
 * `open` turns false the node stays, closed, until every CSS animation named `...-out` under it has finished: the
 * exit keyframes of the components carry that suffix, so a spinner or any other loop inside never holds it up. With
 * no such animation running (reduced motion without the fade, no CSS, a browser without getAnimations, jsdom) the
 * node goes at once, in the same commit, so nothing flashes. A reopen during the exit cancels the wait: the same
 * node is open again and its enter animation restarts. Lowercase: internal.
 */
export function usePresence(open, ref) {
  const [mounted, setMounted] = React.useState(open);
  if (open && !mounted) setMounted(true);
  useIsoLayoutEffect(() => {
    if (open || !mounted) return undefined;
    const node = ref?.current;
    const exits = node && typeof node.getAnimations === 'function'
      ? node.getAnimations({ subtree: true }).filter(a => typeof a.animationName === 'string' && a.animationName.endsWith('-out'))
      : [];
    if (!exits.length) { setMounted(false); return undefined; }
    let live = true;
    Promise.allSettled(exits.map(a => a.finished)).then(() => { if (live) setMounted(false); });
    return () => { live = false; };
  }, [open, mounted, ref]);
  return { present: open || mounted, state: open ? 'open' : 'closed' };
}
/**
 * A behaviour token in milliseconds (`--hold-spinner-delay`, `--hold-spinner-min`, `--guard-click`), read from the
 * document so the web and the native apps wait the same time. Without CSS (jsdom, the server, a page that loads no
 * tokens) it is the token's own value, passed as `fallback`. Lowercase: internal.
 */
export function holdMs(name, fallback) {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const match = /^([\d.]+)(ms|s)$/.exec(raw);
  return match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : fallback;
}
/**
 * The wait gate of a busy control. `busy` is true from the moment `loading` turns on until the spinner has
 * been shown for at least --hold-spinner-min. The spinner itself shows only after --hold-spinner-delay: a request that
 * answers faster never flashes one, and once it shows it stays long enough to be read. Timers are cleared on unmount.
 * Returns { busy, spinner }. Lowercase: internal.
 */
export function useBusyHold(loading) {
  const [spinner, setSpinner] = React.useState(false);
  const shownAt = React.useRef(0);
  const shown = React.useRef(false);
  React.useEffect(() => {
    if (loading) {
      if (shown.current) return undefined;
      const id = setTimeout(() => { shown.current = true; shownAt.current = Date.now(); setSpinner(true); }, holdMs('--hold-spinner-delay', 300));
      return () => clearTimeout(id);
    }
    if (!shown.current) return undefined;
    const left = holdMs('--hold-spinner-min', 500) - (Date.now() - shownAt.current);
    if (left <= 0) { shown.current = false; setSpinner(false); return undefined; }
    const id = setTimeout(() => { shown.current = false; setSpinner(false); }, left);
    return () => clearTimeout(id);
  }, [loading]);
  // The spinner is the hold: a shown spinner keeps the button busy until it goes, so there is no render between loading ending and the hold starting.
  return { busy: Boolean(loading) || spinner, spinner };
}
/**
 * Point several refs at one node.
 *
 * A component that forwards a ref usually needs the same node itself — to
 * anchor an overlay, trap focus, or measure. Lowercase, so it stays an internal
 * helper rather than part of the public namespace.
 */
export function mergeRefs(...refs) {
  return node => {
    for (const r of refs) {
      if (!r) continue;
      if (typeof r === 'function') r(node);
      else r.current = node;
    }
  };
}

const noSubscribe = () => () => {};
const NEW_TAB_WORDS = { en: '(opens in a new tab)', id: '(membuka di tab baru)' };
/**
 * What a link has to know about the page it is on: its host, and the spoken words for a new tab in the page's language. `lang` is
 * the component's own language; without one the `lang` of <html> decides. The server knows neither, so there and while hydrating the
 * host is unknown (every full http(s) address counts as another site) and the words are English unless `lang` says otherwise.
 * Lowercase: internal.
 */
export function useLinkSite(lang) {
  const host = React.useSyncExternalStore(noSubscribe, () => window.location.host, () => undefined);
  const page = React.useSyncExternalStore(noSubscribe, () => document.documentElement.lang, () => undefined);
  const newTab = NEW_TAB_WORDS[/^id\b/i.test(lang || page || '') ? 'id' : 'en'];
  // One object while nothing changes, so a memoised part that takes it does not draw again.
  return React.useMemo(() => ({ host, newTab }), [host, newTab]);
}
// Another host that still belongs in the tab: the Efolusi account, because its sign-in flow returns to the page it started from.
const SAME_TAB_HOSTS = ['my.efolusi.com'];
/** True when an address leaves the site: http or https on another host. mailto:, tel:, an anchor and a relative path never do. */
export function leavesSite(href, host) {
  let url;
  try {
    url = new URL(href, 'https://same.invalid');
  } catch {
    return false;
  }
  return /^https?:$/.test(url.protocol) && !['same.invalid', host, ...SAME_TAB_HOSTS].includes(url.host);
}
/**
 * The one function that draws a site link, and the one place that decides whether it opens a new tab: SiteHeader, SiteHeaderTools,
 * SiteFooter, LegalDocument, FeatureCard, IntegrationGrid and Link all draw through it. `site` is what `useLinkSite` returned.
 *
 * A link that leaves the site gets target="_blank", rel="noopener" and the spoken words after its name. The author can overrule it:
 * `external` true or false first, then a `target` of their own. A `download` link stays in the tab.
 *
 * A link inside the site is a plain <a>, or the page's own link component (`linkComponent`: a router's Link), so a client-routed site
 * keeps client navigation. The component gets the props of an <a> (href, className, aria-*) and children, and renders the <a>. An
 * address `safeHref` refused arrives as `href: undefined`; a router's link needs an address (Next's throws without one), so such an
 * item is a plain <a> with no href, inert, and never reaches the component.
 */
export function renderLink(linkComponent, { site = {}, external, ...props }, ...children) {
  const { href, target, download } = props;
  const stays = download !== undefined && download !== false;
  const opens =
    href !== undefined && (external ?? (target !== undefined ? target === '_blank' : !stays && leavesSite(href, site.host)));
  if (!opens) return React.createElement(href === undefined ? 'a' : linkComponent || 'a', props, ...children);
  const words = site.newTab ?? NEW_TAB_WORDS.en;
  const name = props['aria-label'];
  return React.createElement(
    'a',
    { ...props, target: '_blank', rel: props.rel ?? 'noopener', 'aria-label': name === undefined ? undefined : `${name} ${words}` },
    ...children,
    name === undefined ? React.createElement('span', { className: 'ef-new-tab' }, ` ${words}`) : null,
  );
}
