'use client';
import React from 'react';
import { injectEfCss, renderLink, safeHref } from '../runtime/runtime.jsx';
import { SiteHeaderTools } from './SiteHeaderTools.jsx';
import { Button } from '../forms/Button.jsx';
import { Icon } from '../icons/Icon.jsx';
import { SkipLink } from '../navigation/SkipLink.jsx';
import { menuGlyph, xGlyph } from '../runtime/glyphs.jsx';

// The header of a marketing site: the brand, the links, the header tools (language, theme, GitHub, the one primary
// action, given as data in `tools`) and a phone menu. Meridian fetches nothing.
const CSS = `
.ef-site-header{position:sticky;inset-block-start:0;z-index:var(--z-sticky);background:var(--surface-page);border-bottom:1px solid transparent;transition:border-color var(--dur-fast) var(--ease-enter)}
.ef-site-header[data-scrolled]{border-bottom-color:var(--border-default)}
.ef-site-header__inner{display:flex;align-items:center;gap:var(--space-6);width:100%;max-width:var(--container-max);min-height:calc(var(--control-h-lg) + var(--space-4));margin-inline:auto;padding-inline:var(--space-6)}
.ef-site-header__brand{display:inline-flex;align-items:center;gap:var(--space-2);min-height:var(--tap-min);color:var(--text-primary);font-family:var(--font-display);font-size:var(--text-lg);font-weight:var(--weight-bold);text-decoration:none}
.ef-site-header__nav{display:flex;align-items:center;gap:var(--space-1)}
.ef-site-header__inner>.ef-header-tools{margin-inline-start:auto}
/* The wordmark stands 32px (--space-8) clear of what follows it; the bar's own gap is 24px. */
.ef-site-header__inner>.ef-site-header__brand{margin-inline-end:calc(var(--space-8) - var(--space-6))}
.ef-site-header__link{display:inline-flex;align-items:center;min-height:var(--tap-min);padding-inline:var(--space-3);border-radius:var(--radius-full);color:var(--text-secondary);font-size:var(--text-md);font-weight:var(--weight-medium);text-decoration:none;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-site-header__link:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-site-header__link[aria-current="page"]{color:var(--text-primary);background:var(--surface-sunken)}
.ef-site-header__brand:focus-visible,.ef-site-header__link:focus-visible,.ef-site-header__menu:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-site-header__menu{display:none;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--tap-min);height:var(--tap-min);padding:0;border:1px solid var(--border-strong);border-radius:var(--radius-md);background:transparent;color:var(--text-primary);cursor:pointer}
@media (hover:hover){.ef-site-header__menu:hover{background:var(--surface-sunken)}}
.ef-site-header__menu:active{background:var(--state-pressed)}
.ef-site-header__menu [data-icon="x"]{display:none}
.ef-site-header__menu[aria-expanded="true"] [data-icon="menu"]{display:none}
.ef-site-header__menu[aria-expanded="true"] [data-icon="x"]{display:inline-flex}
.ef-site-header__panel{display:none}
.ef-site-header__scrim{display:none}
@media (max-width:860px){
  /* The bar keeps the brand and the menu button: four 44px tools beside a wordmark do not fit a 320px screen. The tools move into
     the menu: the links, the primary action as a full-width button, then the same boxed buttons in one row. */
  .ef-site-header__nav,.ef-site-header__inner>.ef-header-tools{display:none}
  .ef-site-header__menu{display:inline-flex;margin-inline-start:auto}
  /* The open menu lies over the page under the bar and moves nothing: the panel is out of the flow, a scrim dims the page below it,
     and the page behind it does not scroll (its scroll position stays). Above 860px none of this applies, so a window widened while
     the menu is open lets go of the page again. */
  html:has(.ef-site-header__panel[data-open]){overflow:hidden;scrollbar-gutter:stable}
  .ef-site-header__panel[data-open]{display:flex;flex-direction:column;gap:var(--space-5);position:absolute;z-index:1;inset-inline:0;inset-block-start:100%;max-block-size:calc(100vh - var(--ef-site-header-bottom,100%));max-block-size:calc(100dvh - var(--ef-site-header-bottom,100%));overflow-y:auto;overscroll-behavior:contain;padding:var(--space-3) var(--space-6) var(--space-6);background:var(--surface-page);border-block:1px solid var(--border-default);box-shadow:var(--shadow-md)}
  .ef-site-header__panel[data-open]~.ef-site-header__scrim{display:block;position:absolute;z-index:0;inset-inline:0;inset-block-start:100%;block-size:100vh;block-size:100dvh;background:var(--overlay-scrim)}
  .ef-site-header__panel-nav{display:flex;flex-direction:column;gap:var(--space-1)}
  .ef-site-header__panel .ef-site-header__link{min-height:var(--tap-min);padding-inline:var(--space-2);border-radius:var(--radius-sm)}
  .ef-site-header__panel .ef-header-tools{flex-wrap:wrap}
  .ef-site-header__panel-actions{display:flex;flex-direction:column}
  .ef-site-header__panel-actions .ef-btn{width:100%;height:auto;min-height:var(--control-h-lg);padding-inline:var(--space-5);font-size:var(--text-lg)}
}
@media (prefers-reduced-motion:reduce){.ef-site-header,.ef-site-header__link{transition:none}}
`;

const LABELS = {
  en: {
    menu: 'Menu',
    close: 'Close menu',
    skip: 'Skip to content',
    nav: 'Main',
  },
  id: {
    menu: 'Menu',
    close: 'Tutup menu',
    skip: 'Lewati ke konten',
    nav: 'Utama',
  },
};
const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';

export const SiteHeader = React.forwardRef(function SiteHeader(
  {
    brand,
    brandHref,
    brandLabel,
    links = [],
    tools = {},
    linkComponent,
    lang = 'en',
    labels,
    skipHref = '#main',
    className,
    ...rest
  },
  ref,
) {
  injectEfCss('ef-css-site-header', CSS);
  const text = { ...(LABELS[lang] || LABELS.en), ...labels };
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const panelId = React.useId();
  const menuRef = React.useRef(null);
  const panelRef = React.useRef(null);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  React.useEffect(() => {
    if (!open) return undefined;
    measureBar();
    panelRef.current?.querySelector(FOCUSABLE)?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    const wide = window.matchMedia?.('(max-width: 860px)');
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
  }, [open]);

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
          className: 'ef-site-header__link',
          href: safeHref(l.href, { tel: true }),
          'aria-current': l.current ? 'page' : undefined,
        },
        l.label,
      ),
    );
  const primaryHref = tools.primary ? safeHref(tools.primary.href, { tel: true }) : undefined;

  return (
    <>
      <SkipLink href={skipHref}>{text.skip}</SkipLink>
      <header
        {...rest}
        ref={ref}
        onBlur={onBlur}
        data-slot="site-header"
        data-scrolled={scrolled ? '' : undefined}
        className={`ef-site-header${className ? ` ${className}` : ''}`}
      >
        <div className="ef-site-header__inner">
          {renderLink(
            linkComponent,
            { className: 'ef-site-header__brand', href: safeHref(brandHref) ?? '/', 'aria-label': brandLabel },
            brand,
          )}
          <nav className="ef-site-header__nav" aria-label={text.nav}>
            {navLinks()}
          </nav>
          <SiteHeaderTools
            language={tools.language}
            github={tools.github}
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
            aria-label={open ? text.close : text.menu}
            data-label-close={text.close}
            onClick={() => (open ? close() : setOpen(true))}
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
            <nav className="ef-site-header__panel-nav" aria-label={text.menu}>
              {navLinks()}
            </nav>
          ) : null}
          {tools.primary ? (
            <div className="ef-site-header__panel-actions" data-wrap-buttons="">
              {linkComponent && primaryHref !== undefined ? (
                <Button asChild size="lg">
                  {renderLink(linkComponent, { href: primaryHref }, tools.primary.label)}
                </Button>
              ) : (
                <Button href={primaryHref} size="lg">
                  {tools.primary.label}
                </Button>
              )}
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
