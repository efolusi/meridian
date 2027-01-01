'use client';
import React from 'react';
import { injectEfCss, mergeRefs, renderLink, safeHref, useLinkSite } from '../runtime/runtime.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { Button } from '../forms/Button.jsx';
import { Icon } from '../icons/Icon.jsx';
import { downloadGlyph, githubGlyph, globeGlyph } from '../runtime/glyphs.jsx';

// The tools of every Efolusi site header, always in this order: the language button, the theme button, GitHub, an
// account action (such as Sign in), the one primary action. Each is given as data, so every site draws the same controls at the same size: boxed, 44px high
// (--tap-min) at any pointer and density. The language button shows the code of the language it switches to; its
// full name is the tooltip (shown on hover and on keyboard focus, which title is not), and the accessible name starts with the visible code, without parentheses (`ID, Bahasa Indonesia`),
// so a voice user can say "click ID" (WCAG 2.5.3; axe drops text in parentheses before it checks that the name holds the label).
const CSS = `
.ef-header-tools{display:flex;align-items:center;gap:var(--space-2);min-width:0}
.ef-header-tools .ef-header-tools__button{display:inline-flex;align-items:center;justify-content:center;gap:var(--space-1-5);flex:none;position:relative;box-sizing:border-box;width:auto;min-width:var(--tap-min);height:var(--tap-min);padding:0 var(--space-2-5);border:1px solid var(--border-control);border-radius:var(--radius-md);background:transparent;color:var(--text-secondary);font-family:var(--font-sans);font-size:var(--text-sm);font-weight:var(--weight-semibold);letter-spacing:var(--tracking-wide);line-height:1;text-decoration:none;cursor:pointer;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
.ef-header-tools .ef-header-tools__button:is(.ef-theme-toggle,.ef-header-tools__github){width:var(--tap-min);padding:0}
@media (hover:hover){.ef-header-tools .ef-header-tools__button:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-header-tools .ef-header-tools__button:active{background:var(--state-pressed);color:var(--text-primary)}
.ef-header-tools .ef-header-tools__button:focus-visible{outline:2px solid transparent;box-shadow:var(--focus-ring)}
/* The two actions may shrink, so a long label wraps inside its button instead of pushing the bar wider. */
.ef-header-tools :is(.ef-header-tools__account,.ef-header-tools__primary){flex:0 1 auto;min-width:0;min-height:var(--tap-min);border-radius:var(--radius-md)}
/* The download action: 16px side padding (its icon is drawn at 20px), as the header standard says. */
.ef-header-tools__primary.ef-btn{padding-inline:var(--space-4)}
.ef-header-tools .ef-header-tools__tip{position:absolute;inset-block-start:calc(100% + var(--space-1-5));inset-inline-start:50%;z-index:var(--z-tooltip);translate:-50% 0;padding:var(--space-1) var(--space-2);border-radius:var(--radius-sm);background:var(--surface-inverse);color:var(--text-inverse);font-size:var(--text-xs);font-weight:var(--weight-medium);letter-spacing:normal;line-height:var(--leading-tight);white-space:nowrap;pointer-events:none;display:none}
/* Hidden tooltips take no room, so one near the page edge never makes the page scroll sideways. */
@media (hover:hover){.ef-header-tools .ef-header-tools__button:hover>.ef-header-tools__tip{display:block}}
.ef-header-tools .ef-header-tools__button:focus-visible>.ef-header-tools__tip{display:block}
/* Escape hides a shown tooltip without moving focus (WCAG 1.4.13); leaving or blurring the button lets it show again. */
.ef-header-tools .ef-header-tools__button[data-tip-dismissed]>.ef-header-tools__tip{display:none}
/* (0,4,0): it must outrank ThemeToggle's own hover and focus rules, which come later. */
.ef-header-tools .ef-theme-toggle[data-tip-dismissed] .ef-theme-toggle__tip{width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:reduce){.ef-header-tools .ef-header-tools__button{transition:none}}
`;

// Each language spelled in itself; another code falls back to Intl, then to the code.
const OWN_NAMES = { en: 'English', id: 'Bahasa Indonesia' };
function ownName(code) {
  if (OWN_NAMES[code]) return OWN_NAMES[code];
  try {
    const spelled = new Intl.DisplayNames([code], { type: 'language' }).of(code);
    if (spelled && spelled !== code) return spelled.charAt(0).toLocaleUpperCase(code) + spelled.slice(1);
  } catch {
    /* an unknown code: the code stands in */
  }
  return code.toUpperCase();
}

/** The account or the primary action as a large Button link: secondary for the account, primary for the main action. renderLink
 *  draws the anchor: a router's link when one is given, a new tab when the address leaves the site. */
export function headerAction(action, { variant, className, linkComponent, site, key }) {
  const href = safeHref(action.href, { tel: true });
  // The primary action draws an icon before its label: the download icon unless `icon` names another, or is null for none.
  // The account action draws one only when `icon` names it (Sign in: 'log-in').
  const icon =
    variant === 'primary' ? (action.icon === undefined ? downloadGlyph : action.icon) : (action.icon ?? null);
  const label = icon ? (
    <>
      <Icon name={icon} size={20} aria-hidden="true" />
      {action.label}
    </>
  ) : (
    action.label
  );
  // renderLink draws the anchor and the Button dresses it (asChild). An address `safeHref` refused leaves a button with none.
  const link = { asChild: href !== undefined };
  return (
    <Button key={key} size="lg" variant={variant} className={className} {...link}>
      {link.asChild ? renderLink(linkComponent, { site, external: action.external, href }, label) : label}
    </Button>
  );
}

export const SiteHeaderTools = React.forwardRef(function SiteHeaderTools(
  { language, github, account, primary, lang = 'en', linkComponent, className, ...rest },
  ref,
) {
  injectEfCss('ef-css-header-tools', CSS);
  // Escape dismisses the tooltip of the tool under the pointer or with the focus; the next hover or focus shows it again.
  const root = React.useRef(null);
  React.useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    let hovered = null;
    const button = (t) => (t instanceof Element ? t.closest('.ef-header-tools__button') : null);
    const clear = (e) => button(e.target)?.removeAttribute('data-tip-dismissed');
    const enter = (e) => {
      if (button(e.target) === e.target) hovered = e.target;
    };
    const leave = (e) => {
      if (e.target === hovered) hovered = null;
      clear(e);
    };
    const key = (e) => {
      if (e.key !== 'Escape') return;
      const focused = button(document.activeElement);
      for (const b of new Set([hovered, focused && el.contains(focused) ? focused : null])) {
        if (b) b.setAttribute('data-tip-dismissed', '');
      }
    };
    el.addEventListener('pointerenter', enter, true);
    el.addEventListener('pointerleave', leave, true);
    el.addEventListener('focusout', clear);
    document.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerenter', enter, true);
      el.removeEventListener('pointerleave', leave, true);
      el.removeEventListener('focusout', clear);
      document.removeEventListener('keydown', key);
    };
  }, []);
  const site = useLinkSite(lang);
  const languageHref = language ? safeHref(language.href) : undefined;
  const githubHref = safeHref(github);
  const name = language ? language.name || ownName(language.code) : null;
  return (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      data-slot="header-tools"
      data-wrap-buttons=""
      className={`ef-header-tools${className ? ` ${className}` : ''}`}
    >
      {language ? (
        <a
          className="ef-header-tools__button ef-header-tools__language"
          data-slot="header-language"
          href={languageHref}
          hrefLang={language.code}
          lang={language.code}
          aria-label={`${language.code.toUpperCase()}, ${name}`}
        >
          <Icon name={globeGlyph} size={20} aria-hidden="true" />
          <span className="ef-header-tools__code" aria-hidden="true">
            {language.code.toUpperCase()}
          </span>
          <span className="ef-header-tools__tip" aria-hidden="true">
            {name}
          </span>
        </a>
      ) : null}
      <ThemeToggle lang={lang} className="ef-header-tools__button" />
      {github
        ? renderLink(
            undefined,
            {
              site,
              className: 'ef-header-tools__button ef-header-tools__github',
              href: githubHref,
              'aria-label': 'GitHub',
            },
            <Icon name={githubGlyph} size={20} aria-hidden="true" />,
            <span className="ef-header-tools__tip" aria-hidden="true">
              GitHub
            </span>,
          )
        : null}
      {account
        ? headerAction(account, {
            variant: 'secondary',
            className: 'ef-header-tools__account',
            linkComponent,
            site,
          })
        : null}
      {primary
        ? headerAction(primary, {
            variant: 'primary',
            className: 'ef-header-tools__primary',
            linkComponent,
            site,
          })
        : null}
    </div>
  );
});
