'use client';
import React from 'react';
import { injectEfCss, renderLink, safeHref, useLinkSite } from '../runtime/runtime.jsx';
import { SiteHeaderTools, headerAction } from './SiteHeaderTools.jsx';
import { Icon } from '../icons/Icon.jsx';
import { SkipLink } from '../navigation/SkipLink.jsx';
import { menuGlyph, xGlyph } from '../runtime/glyphs.jsx';

// The header of a marketing site: the brand, the links, the header tools (language, theme, GitHub, an account action, the
// one primary action, given as data in `tools`) and a phone menu. Meridian fetches nothing.
const CSS = `
/* The bar keeps the live product headers' container and edge: a 1px bottom edge always shown, drawn inside the bar (an inset shadow) so
   the header is 76px high above the fold and 64px below it, as the header standard says; the content min(1200px, the viewport
   less two 16px gutters), centred. A site sets its own on .ef-site-header: --ef-site-header-gutter and --ef-site-header-max. */
.ef-site-header{position:sticky;inset-block-start:0;z-index:var(--z-sticky);background:var(--surface-page);box-shadow:inset 0 -1px 0 var(--border-default)}
.ef-site-header__inner{display:flex;align-items:center;gap:var(--space-6);box-sizing:border-box;width:100%;max-width:calc(var(--ef-site-header-max,1200px) + 2 * var(--ef-site-header-gutter,16px));min-height:calc(var(--tap-min) + var(--space-8));margin-inline:auto;padding-inline:var(--ef-site-header-gutter,16px)}
/* The brand keeps the look of the live product headers: by default 22px, weight 600, line height 1, the
   display tracking (--tracking-display) and 10px from the mark. A site sets its own on .ef-site-header in its stylesheet (Cops: 23px, 650, -0.03em). */
.ef-site-header__brand{display:inline-flex;align-items:center;gap:var(--ef-site-header-brand-gap,var(--space-2-5));min-height:var(--tap-min);color:var(--text-primary);font-family:var(--font-display);font-size:var(--ef-site-header-brand-size,22px);font-weight:var(--ef-site-header-brand-weight,600);line-height:1;letter-spacing:var(--ef-site-header-brand-tracking,var(--tracking-display));text-decoration:none}
.ef-site-header__nav{display:flex;align-items:center;gap:var(--space-1)}
.ef-site-header__inner>.ef-header-tools{flex:0 1 auto;margin-inline-start:auto}
/* The bar is 76px high above the fold (the 44px tools and 16px above and below), as the header standard says. */
/* The links take the header standard's corner, --radius-md; a site sets its own with --ef-site-header-link-radius. The phone
   menu rows stay square (no corner, set in the phone block). */
/* The wordmark stands 32px (--space-8) clear of what follows it; the bar's own gap is 24px. */
.ef-site-header__inner>.ef-site-header__brand{margin-inline-end:calc(var(--space-8) - var(--space-6))}
.ef-site-header__link{display:inline-flex;align-items:center;min-height:var(--tap-min);padding-inline:var(--space-3);border-radius:var(--ef-site-header-link-radius,var(--radius-md));color:var(--text-secondary);font-size:var(--text-md);font-weight:var(--weight-medium);text-decoration:none;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-site-header__link:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-site-header__link[aria-current="page"]{color:var(--text-primary);background:var(--surface-sunken)}
.ef-site-header__brand:focus-visible,.ef-site-header__link:focus-visible,.ef-site-header__menu:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-site-header__menu{display:none;position:relative;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--tap-min);height:var(--tap-min);padding:0;border:1px solid var(--border-control);border-radius:var(--radius-md);background:transparent;color:var(--text-primary);cursor:pointer}
@media (hover:hover){.ef-site-header__menu:hover{background:var(--surface-sunken)}}
.ef-site-header__menu:active{background:var(--state-pressed)}
/* Both icons are always drawn, the X over the menu icon, and aria-expanded picks the one that shows. */
.ef-site-header__menu [data-icon="x"]{position:absolute;inset:0;margin:auto;opacity:0}
/* The menu and close icons draw the live headers' stroke (2); a site sets its own (Toolips: 1.5). */
.ef-site-header__menu svg *{stroke-width:var(--ef-site-header-menu-stroke,2)}
.ef-site-header__menu[aria-expanded="true"] [data-icon="menu"]{opacity:0}
.ef-site-header__menu[aria-expanded="true"] [data-icon="x"]{opacity:1}
.ef-site-header__panel{display:none}
.ef-site-header__scrim{display:none}
/* Opening shows the panel and the scrim, which starts their one fade; the scrim fades with the panel, so no dark page flashes through it.
   Closing is at once. The state, the focus and the layout never wait for it. Reduced motion has neither the fade nor the icon's. */
@keyframes ef-site-header-in{from{opacity:0}}
@media (prefers-reduced-motion:no-preference){
  .ef-site-header__panel,.ef-site-header__scrim{animation:ef-site-header-in var(--dur-slow) var(--ease-enter)}
  .ef-site-header__menu [data-icon]{transition:opacity var(--dur-fast) var(--ease-enter)}
}
@media (max-width:859px){
  /* Below the fold the bar keeps the brand and the menu button; the tools move into the menu: the links as rows, the primary
     action and under it the account action as full-width buttons, then the boxed tools in one row. 859px is the default fold
     (Cops, Zoyya, Serv); every other live site's fold is site-header-folds/<N>.css, the same rules scoped to that header, which only
     that site links (tests/header-standard.test.jsx keeps them equal). The open menu
     lies over the page under the bar and moves nothing; the page behind it does not scroll. Its rows and buttons start and end where
     the bar's content does: the bar's own gutter, or the margin that centres --ef-site-header-max when the window is wider. */
  .ef-site-header .ef-site-header__nav,.ef-site-header .ef-site-header__inner>.ef-header-tools{display:none}
  .ef-site-header .ef-site-header__inner{min-height:calc(var(--tap-min) + var(--space-5))}
  .ef-site-header .ef-site-header__menu{display:inline-flex;margin-inline-start:auto}
  html:has(.ef-site-header__panel[data-open]){overflow:hidden;scrollbar-gutter:stable}
  .ef-site-header .ef-site-header__panel[data-open]{display:flex;flex-direction:column;gap:var(--space-5);position:absolute;z-index:1;inset-inline:0;inset-block-start:100%;max-block-size:calc(100vh - var(--ef-site-header-bottom,100%));max-block-size:calc(100dvh - var(--ef-site-header-bottom,100%));overflow-y:auto;overscroll-behavior:contain;padding-block:var(--space-2) var(--space-6);padding-inline:max(var(--ef-site-header-gutter,16px),(100% - var(--ef-site-header-max,1200px)) / 2);background:var(--surface-page);border-block:1px solid var(--border-default);box-shadow:var(--shadow-md)}
  .ef-site-header .ef-site-header__panel[data-open]~.ef-site-header__scrim{display:block;position:absolute;z-index:0;inset-inline:0;inset-block-start:100%;block-size:100vh;block-size:100dvh;background:var(--overlay-scrim)}
  .ef-site-header .ef-site-header__panel-nav{display:flex;flex-direction:column}
  .ef-site-header .ef-site-header__panel .ef-site-header__link{min-height:52px;padding:14px 4px;border-radius:0;border-bottom:1px solid var(--border-default);background:none;color:var(--text-primary);font-size:17px;font-weight:var(--weight-regular)}
  .ef-site-header .ef-site-header__panel .ef-site-header__link[aria-current="page"]{background:none;font-weight:var(--weight-semibold)}
  .ef-site-header .ef-site-header__panel .ef-site-header__link:focus-visible{border-radius:var(--radius-md)}
  .ef-site-header .ef-site-header__panel .ef-header-tools{flex-wrap:wrap}
  /* Header standard line 45: language, theme and GitHub stay one row of boxed tools. Meridian's CSS is in a cascade layer, so any
     unlayered site rule (header a{display:block;width:100%;min-width:100%}, header div{flex-direction:column}) would win at any specificity; only
     !important in the layer outranks it. It holds just the row's layout and the tools' box, nothing a site themes. */
  .ef-site-header .ef-site-header__panel .ef-header-tools{display:flex!important;flex-direction:row!important;align-items:center!important;width:auto!important}
  .ef-site-header .ef-site-header__panel .ef-header-tools .ef-header-tools__button{display:inline-flex!important;flex:none!important;width:auto!important;min-width:var(--tap-min)!important;height:var(--tap-min)!important}
  .ef-site-header .ef-site-header__panel .ef-header-tools .ef-header-tools__button:is(.ef-theme-toggle,.ef-header-tools__github){width:var(--tap-min)!important}
  .ef-site-header .ef-site-header__panel-actions{display:flex;flex-direction:column;gap:var(--space-3)}
  .ef-site-header .ef-site-header__panel-actions .ef-btn{width:100%;height:auto;min-height:var(--control-h-lg);padding-inline:var(--space-5);border-radius:var(--radius-md);font-size:var(--text-lg)}
}
/* The skip link shows below the bar, so it covers nothing of it (84px: under the 76px bar with 8px to spare). */
.ef-skip.ef-site-header__skip{position:fixed;inset-block-start:calc(var(--tap-min) + var(--space-8) + var(--space-2))}
/* In the menu the tools start at the panel's edge: their tooltips open from their start edge, so they stay inside the viewport. */
.ef-site-header .ef-site-header__panel .ef-header-tools .ef-header-tools__tip{inset-inline-start:0;translate:none}
.ef-site-header .ef-site-header__panel .ef-header-tools .ef-theme-toggle__tip{inset-inline-start:0;inset-inline-end:auto}
@media (prefers-reduced-motion:reduce){.ef-site-header__link{transition:none}}
`;

const LABELS = {
  en: {
    menu: 'Menu',
    on: 'on',
    panel: 'Menu',
    skip: 'Skip to content',
    nav: 'Main',
  },
  id: {
    menu: 'Menu',
    on: 'di',
    panel: 'Menu',
    skip: 'Lewati ke konten',
    nav: 'Utama',
  },
};
// The fold: at and below it the phone bar shows. Each live product site keeps its own switch width (read on 2026-12-28): 859 Cops,
// Zoyya and Serv (the default, in this component's CSS); 868 Toolips, 872 Cuwan, 899 Komando, 911 Kongkow and 1080 Trady, each in
// site-header-folds/<N>.css, a static file only that site links, so a strict style-src holds and no site ships another's rules.
// Another value falls back to 859 with a warning.
const FOLD_FLOOR = 859;
const FOLDS = [FOLD_FLOOR, 868, 872, 899, 911, 1080];
const warnedFolds = new Set();
const foldOf = (fold) => {
  if (fold === undefined || FOLDS.includes(fold)) return fold ?? FOLD_FLOOR;
  if (!warnedFolds.has(fold) && typeof console !== 'undefined') {
    warnedFolds.add(fold);
    console.warn(
      `[meridian] <SiteHeader fold={${fold}}> has no rules; Meridian has the folds ${FOLDS.join(', ')}, so the header folds at ${FOLD_FLOOR}px.`,
    );
  }
  return FOLD_FLOOR;
};
// Warnings for the ways a site can still break line 45 of the header standard with this part. Each says once per message.
const warned = new Set();
const warnOnce = (message) => {
  if (warned.has(message) || typeof console === 'undefined') return;
  warned.add(message);
  console.warn(`[meridian] ${message}`);
};
// A language spelled in itself, as a language switch would show it.
const LANGUAGE_NAMES = /^(english|bahasa indonesia|indonesia|indonesian|en|id)$/i;
// A link to a language root only: /id, /en/, /en-US.
const LANGUAGE_ROOT = /^\/([a-z]{2}(?:-[a-z]{2})?)\/?$/i;
// True when a link in `links` looks like a language switch: it carries hreflang, its href is the root of another language (the
// root of the page's own language is its home page), or its label is a language's own name.
function looksLikeLanguageLink(link, lang) {
  if (!link) return false;
  if (link.hreflang || link.hrefLang) return true;
  const root = typeof link.href === 'string' ? LANGUAGE_ROOT.exec(link.href)?.[1].toLowerCase() : undefined;
  if (root && root !== String(lang).toLowerCase()) return true;
  return typeof link.label === 'string' && LANGUAGE_NAMES.test(link.label.trim());
}
const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';

export const SiteHeader = React.forwardRef(function SiteHeader(
  {
    brand,
    brandHref,
    brandLabel,
    links = [],
    tools = {},
    fold,
    linkComponent,
    lang = 'en',
    labels,
    skipHref = '#main',
    className,
    children,
    ...rest
  },
  ref,
) {
  injectEfCss('ef-css-site-header', CSS);
  links
    .filter((l) => looksLikeLanguageLink(l, lang))
    .forEach((l) =>
      warnOnce(
        `<SiteHeader> link "${l.label}" (${l.href}) looks like a language switch; give it as tools.language, so the phone menu shows it as a boxed tool and not a full-width row (header standard, line 45).`,
      ),
    );
  if (children != null && children !== false)
    warnOnce(
      '<SiteHeader> draws no children; they are dropped. Give links in `links` and tools in `tools`, so the phone menu keeps its order.',
    );
  const text = { ...(LABELS[lang] || LABELS.en), ...labels };
  const site = useLinkSite(lang);
  const foldPx = foldOf(fold);
  const [open, setOpen] = React.useState(false);
  const panelId = React.useId();
  const menuRef = React.useRef(null);
  const panelRef = React.useRef(null);
  // How the menu opened: the first link's ring shows only after a keyboard open (a click with detail 0), as the header standard says.
  const keyOpen = React.useRef(false);

  // Closing hands focus back to the menu button, except when focus already left for the page or the window got wide. Focus never scrolls
  // the page (a page with scroll-padding-top would jump).
  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) menuRef.current?.focus({ preventScroll: true });
  };
  // The panel is as high as the room under the bar: the bar's real bottom edge is read, so a banner above the bar is accounted for.
  const measureBar = () => {
    const bar = menuRef.current?.closest('[data-slot="site-header"]');
    bar?.style.setProperty('--ef-site-header-bottom', `${Math.ceil(bar.getBoundingClientRect().bottom)}px`);
  };

  // A fold other than 859 needs site-header-folds/<N>.css. Without it the CSS folds at 859 while the script folds at <N>: between
  // the two the bar shows neither the tools' room nor the menu button. Cheap to see: the fold file scopes its rules to
  // [data-fold="<N>"], so a stylesheet that holds that text is linked.
  React.useEffect(() => {
    if (foldPx === FOLD_FLOOR || typeof document === 'undefined') return;
    const mark = `[data-fold="${foldPx}"]`;
    const linked = [...document.styleSheets].some((sheet) => {
      try {
        return [...sheet.cssRules].some((r) => r.cssText.includes(mark));
      } catch {
        // a stylesheet from another origin cannot be read: give it the benefit of the doubt
        return true;
      }
    });
    if (!linked)
      warnOnce(
        `<SiteHeader fold={${foldPx}}> needs site-header-folds/${foldPx}.css linked beside the site's styles; without it the bar folds at ${FOLD_FLOOR}px while the menu closes at ${foldPx}px.`,
      );
  }, [foldPx]);

  React.useEffect(() => {
    if (!open) return undefined;
    measureBar();
    panelRef.current?.querySelector(FOCUSABLE)?.focus({ preventScroll: true, focusVisible: keyOpen.current });
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    const wide = window.matchMedia?.(`(max-width: ${foldPx}px)`);
    const onWide = () => {
      if (!wide.matches) close(false);
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', measureBar);
    wide?.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', measureBar);
      wide?.removeEventListener('change', onWide);
    };
  }, [open, foldPx]);

  // Tabbing out of the open menu into the page closes it. A click on the scrim has no focus target, so it is the scrim's own handler.
  const onBlur = (e) => {
    rest.onBlur?.(e);
    if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(false);
  };
  // Choosing a link, the language or the primary action closes the menu; the theme button keeps it open.
  const onPanelClick = (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest('[data-slot="theme-toggle"]')) return;
    if (el.closest('a[href]') || el.closest('button')) close();
  };
  const navLinks = () =>
    links.map((l) =>
      renderLink(
        linkComponent,
        {
          key: l.href,
          site,
          external: l.external,
          className: 'ef-site-header__link',
          href: safeHref(l.href, { tel: true }),
          'aria-current': l.current ? 'page' : undefined,
          // A link that leaves the site names where it goes, after its visible text: "Docs, on GitHub".
          'aria-label': l.offsite ? `${l.label}, ${text.on} ${l.offsite}` : undefined,
        },
        l.label,
      ),
    );

  return (
    <>
      <SkipLink href={skipHref} className="ef-site-header__skip">
        {text.skip}
      </SkipLink>
      <header
        {...rest}
        ref={ref}
        onBlur={onBlur}
        data-slot="site-header"
        data-fold={foldPx}
        className={`ef-site-header${className ? ` ${className}` : ''}`}
      >
        <div className="ef-site-header__inner">
          {renderLink(
            linkComponent,
            { site, className: 'ef-site-header__brand', href: safeHref(brandHref) ?? '/', 'aria-label': brandLabel },
            brand,
          )}
          <nav className="ef-site-header__nav" aria-label={text.nav}>
            {navLinks()}
          </nav>
          <SiteHeaderTools
            language={tools.language}
            github={tools.github}
            account={tools.account}
            primary={tools.primary}
            lang={lang}
            linkComponent={linkComponent}
          />
          <button
            ref={menuRef}
            type="button"
            className="ef-site-header__menu"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={text.menu}
            onClick={(e) => {
              keyOpen.current = e.detail === 0;
              if (open) close();
              else setOpen(true);
            }}
          >
            <Icon name={menuGlyph} size={20} data-icon="menu" aria-hidden="true" />
            <Icon name={xGlyph} size={20} data-icon="x" aria-hidden="true" />
          </button>
        </div>
        <div
          ref={panelRef}
          id={panelId}
          className="ef-site-header__panel"
          data-open={open ? '' : undefined}
          onClick={onPanelClick}
        >
          {links.length ? (
            <nav className="ef-site-header__panel-nav" aria-label={text.panel}>
              {navLinks()}
            </nav>
          ) : null}
          {tools.primary || tools.account ? (
            <div className="ef-site-header__panel-actions" data-wrap-buttons="">
              {tools.primary
                ? headerAction(tools.primary, { variant: 'primary', linkComponent, site, key: 'primary' })
                : null}
              {tools.account
                ? headerAction(tools.account, { variant: 'secondary', linkComponent, site, key: 'account' })
                : null}
            </div>
          ) : null}
          <SiteHeaderTools language={tools.language} github={tools.github} lang={lang} />
        </div>
        <div
          className="ef-site-header__scrim"
          data-slot="site-header-scrim"
          aria-hidden="true"
          onClick={() => close()}
        />
      </header>
    </>
  );
});
