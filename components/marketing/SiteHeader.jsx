'use client';
import React from 'react';
import { injectEfCss, isElementOfType, renderLink, safeHref } from '../runtime/runtime.jsx';
import { LanguageSwitch } from './LanguageSwitch.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { Icon } from '../icons/Icon.jsx';
import { SkipLink } from '../navigation/SkipLink.jsx';
import { menuGlyph, xGlyph } from '../runtime/glyphs.jsx';

// The header of a marketing site. Products put their own account entry, theme
// control and main call to action in `actions`; Meridian fetches nothing.
const CSS = `
.ef-site-header{position:sticky;inset-block-start:0;z-index:var(--z-sticky);background:var(--surface-page);border-bottom:1px solid transparent;transition:border-color var(--dur-fast) var(--ease-enter)}
.ef-site-header[data-scrolled]{border-bottom-color:var(--border-default)}
.ef-site-header__inner{display:flex;align-items:center;gap:var(--space-6);width:100%;max-width:var(--container-max);min-height:calc(var(--control-h-lg) + var(--space-4));margin-inline:auto;padding-inline:var(--space-6)}
.ef-site-header__brand{display:inline-flex;align-items:center;gap:var(--space-2);min-height:var(--tap-min);color:var(--text-primary);font-family:var(--font-display);font-size:var(--text-lg);font-weight:var(--weight-bold);text-decoration:none}
.ef-site-header__nav{display:flex;align-items:center;gap:var(--space-1);margin-inline-end:auto}
/* The wordmark stands 32px (--space-8) clear of what follows it; the bar's own gap is 24px. */
.ef-site-header__inner>.ef-site-header__brand{margin-inline-end:calc(var(--space-8) - var(--space-6))}
.ef-site-header__link{display:inline-flex;align-items:center;min-height:var(--tap-min);padding-inline:var(--space-3);border-radius:var(--radius-full);color:var(--text-secondary);font-size:var(--text-md);font-weight:var(--weight-medium);text-decoration:none;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-site-header__link:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-site-header__link[aria-current="page"]{color:var(--text-primary);background:var(--surface-sunken)}
.ef-site-header__brand:focus-visible,.ef-site-header__link:focus-visible,.ef-site-header__menu:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-site-header__actions{display:flex;align-items:center;gap:var(--space-2)}
.ef-site-header__menu{display:none;align-items:center;justify-content:center;width:var(--control-h-md);height:var(--control-h-md);padding:0;border:0;border-radius:var(--radius-full);background:transparent;color:var(--text-primary);cursor:pointer}
@media (hover:hover){.ef-site-header__menu:hover{background:var(--surface-sunken)}}
.ef-site-header__menu:active{background:var(--state-pressed)}
.ef-site-header__menu [data-icon="x"]{display:none}
.ef-site-header__menu[aria-expanded="true"] [data-icon="menu"]{display:none}
.ef-site-header__menu[aria-expanded="true"] [data-icon="x"]{display:inline-flex}
.ef-site-header__panel{display:none}
.ef-site-header__scrim{display:none}
@media (max-width:860px){
  .ef-site-header__nav,.ef-site-header__actions{display:none}
  .ef-site-header__menu{display:inline-flex;margin-inline-start:auto}
  /* The open menu lies over the page under the bar and moves nothing: the panel is out of the flow, a scrim dims the page below it,
     and the page behind it does not scroll (its scroll position stays). Above 860px none of this applies, so a window widened while
     the menu is open lets go of the page again. */
  html:has(.ef-site-header__panel[data-open]){overflow:hidden;scrollbar-gutter:stable}
  .ef-site-header__panel[data-open]{display:flex;flex-direction:column;gap:var(--space-5);position:absolute;z-index:1;inset-inline:0;inset-block-start:100%;max-block-size:calc(100vh - var(--ef-site-header-bottom,100%));max-block-size:calc(100dvh - var(--ef-site-header-bottom,100%));overflow-y:auto;overscroll-behavior:contain;padding:var(--space-3) var(--space-6) var(--space-6);background:var(--surface-page);border-block:1px solid var(--border-default);box-shadow:var(--shadow-md)}
  .ef-site-header__panel[data-open]~.ef-site-header__scrim{display:block;position:absolute;z-index:0;inset-inline:0;inset-block-start:100%;block-size:100vh;block-size:100dvh;background:var(--overlay-scrim)}
  .ef-site-header__panel-nav{display:flex;flex-direction:column;gap:var(--space-1)}
  .ef-site-header__panel .ef-site-header__link{min-height:var(--tap-min);padding-inline:var(--space-2);border-radius:var(--radius-sm)}
  /* The actions are full-width buttons, large; the primary one comes first, as in the footer of a Dialog on a phone. */
  .ef-site-header__panel-actions{display:flex;flex-direction:column-reverse;gap:var(--space-3)}
  .ef-site-header__panel-actions .ef-btn:not(.ef-btn--link){width:100%;height:auto;min-height:var(--control-h-lg);padding-inline:var(--space-5);font-size:var(--text-lg)}
  .ef-site-header__panel-settings{display:flex;flex-direction:column;border-block-start:1px solid var(--border-default)}
  .ef-site-header__setting{display:flex;align-items:center;justify-content:space-between;gap:var(--space-4);min-height:calc(var(--tap-min) + var(--space-3));border-block-end:1px solid var(--border-default)}
  .ef-site-header__setting:last-child{border-block-end:0}
  .ef-site-header__setting-label{color:var(--text-primary);font-size:var(--text-md);font-weight:var(--weight-medium)}
}
@media (prefers-reduced-motion:reduce){.ef-site-header,.ef-site-header__link{transition:none}}
`;

const LABELS = {
  en: {
    menu: 'Menu',
    close: 'Close menu',
    skip: 'Skip to content',
    nav: 'Main',
    settings: 'Settings',
    language: 'Language',
    theme: 'Theme',
  },
  id: {
    menu: 'Menu',
    close: 'Tutup menu',
    skip: 'Lewati ke konten',
    nav: 'Utama',
    settings: 'Pengaturan',
    language: 'Bahasa',
    theme: 'Tema',
  },
};
// A ThemeToggle or a LanguageSwitch passed in `actions` (how the docs told consumers to do it) is a setting: it is drawn in the settings
// group like the same element passed in its own slot, not among the buttons. The slot given wins; any other element stays in `actions`.
function takeSettings(actions, { languageSwitch, themeToggle }) {
  const taken = {};
  const rest = [];
  const walk = (node) =>
    React.Children.toArray(node).forEach((child) => {
      if (React.isValidElement(child) && child.type === React.Fragment) return walk(child.props.children);
      if (!themeToggle && !taken.themeToggle && isElementOfType(child, ThemeToggle)) taken.themeToggle = child;
      else if (!languageSwitch && !taken.languageSwitch && isElementOfType(child, LanguageSwitch))
        taken.languageSwitch = child;
      else rest.push(React.isValidElement(child) ? React.cloneElement(child, { key: `a${rest.length}` }) : child);
      return undefined;
    });
  walk(actions);
  if (!taken.themeToggle && !taken.languageSwitch) return { actions, languageSwitch, themeToggle };
  return {
    actions: rest.length ? rest : null,
    languageSwitch: languageSwitch ?? taken.languageSwitch,
    themeToggle: themeToggle ?? taken.themeToggle,
  };
}
const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';

export const SiteHeader = React.forwardRef(function SiteHeader(
  {
    brand,
    brandHref,
    brandLabel,
    links = [],
    actions: actionsProp,
    languageSwitch: languageSwitchProp,
    themeToggle: themeToggleProp,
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
  const { actions, languageSwitch, themeToggle } = takeSettings(actionsProp, {
    languageSwitch: languageSwitchProp,
    themeToggle: themeToggleProp,
  });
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
  // Choosing a link or an action closes the menu; a switch of the settings group, or any theme toggle, keeps it open.
  const onPanelClick = (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest('[data-slot="theme-toggle"]')) return;
    if (el.closest('a[href]') || (el.closest('button') && !el.closest('.ef-site-header__panel-settings'))) close();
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
  const hasSettings = Boolean(languageSwitch || themeToggle);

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
          <div className="ef-site-header__actions" data-wrap-buttons="">
            {languageSwitch}
            {themeToggle}
            {actions}
          </div>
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
          {actions ? (
            <div className="ef-site-header__panel-actions" data-wrap-buttons="">
              {actions}
            </div>
          ) : null}
          {hasSettings ? (
            <div className="ef-site-header__panel-settings" role="group" aria-label={text.settings}>
              {languageSwitch ? (
                <div className="ef-site-header__setting">
                  <span className="ef-site-header__setting-label">{text.language}</span>
                  {languageSwitch}
                </div>
              ) : null}
              {themeToggle ? (
                <div className="ef-site-header__setting">
                  <span className="ef-site-header__setting-label">{text.theme}</span>
                  {themeToggle}
                </div>
              ) : null}
            </div>
          ) : null}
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
