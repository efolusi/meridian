'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { Badge } from '../display/Badge.jsx';
import { useThemeState } from '../marketing/ThemeToggle.jsx';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '../overlay/DropdownMenu.jsx';
import { useDirection } from '../display/Direction.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../feedback/Tooltip.jsx';
import { injectEfCss, opensElsewhere, safeHref, useIsoLayoutEffect } from '../runtime/runtime.jsx';
import { AccountCard } from './AccountCard.jsx';
import { externalLinkGlyph, logOutGlyph, moonGlyph, panelLeftGlyph, sunGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-sidenav{display:flex;flex-direction:column;width:240px;flex:none;overflow:hidden;background:var(--surface-subtle);border-inline-end:1px solid var(--border-default);align-self:stretch}
.ef-sidenav[data-ready]{transition:width var(--dur-slow) var(--ease-standard)}
.ef-sidenav__brand{display:flex;align-items:center;gap:var(--space-2);padding:var(--space-4) var(--space-3) var(--space-4) var(--space-4)}
.ef-sidenav__toggle{display:inline-flex;align-items:center;justify-content:center;flex:none;width:var(--control-h-sm-plus);height:var(--control-h-sm-plus);margin-inline-start:auto;padding:0;border:none;border-radius:var(--radius-sm);cursor:pointer;background:transparent;color:var(--text-secondary);transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-sidenav__toggle:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-sidenav__toggle:focus-visible{outline:none;box-shadow:var(--focus-ring)}
[dir=rtl] .ef-sidenav__toggle .ef-sidenav__icon{transform:scaleX(-1)}
.ef-sidenav__group{font-size:var(--text-2xs);font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:var(--text-muted);padding:var(--space-4) var(--space-6) var(--space-2)}
.ef-sidenav__item{position:relative;display:flex;align-items:center;gap:var(--space-3);width:calc(100% - 24px);margin:0 var(--space-3);height:34px;padding:0 var(--space-3);border:none;border-radius:var(--radius-sm);cursor:pointer;text-align:start;background:transparent;color:var(--text-secondary);font-family:var(--font-sans);font-size:var(--text-md);font-weight:500;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-sidenav__item:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-sidenav__item--on{background:var(--border-default);color:var(--text-primary);font-weight:600}
.ef-sidenav__item:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-sidenav__item[data-disabled=true]{pointer-events:none;opacity:.5}
.ef-sidenav__foot{margin-top:auto;padding:var(--space-4) var(--space-3) var(--space-3)}
/* The panel is portaled and the dropdown's own .ef-dropdown-menu__content{min-width:128px} is injected after this sheet, so a one-class rule here lost to it (the menu measured 128px). Two classes win. The floor is the card's width (set when the menu opens). */
.ef-dropdown-menu__content.ef-sidenav__menu{width:max-content;min-width:max(208px,var(--ef-sidenav-menu-min,0px));max-width:calc(100vw - 16px);box-sizing:border-box;overscroll-behavior:contain}
.ef-dropdown-menu__label.ef-sidenav__menu-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-muted);font-weight:var(--weight-regular);user-select:text}
.ef-sidenav__row-text{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ef-sidenav__row-end{flex:none;color:var(--text-muted)}
/* A choice row is not a button: no ground at hover, focus or press. Only its two pills take focus. */
.ef-sidenav__choice{display:flex;align-items:center;justify-content:space-between;gap:var(--space-3);min-height:var(--control-h-md);padding:var(--space-1) var(--space-2)}
.ef-sidenav__choice-label{display:inline-flex;align-items:center;flex:none;gap:var(--gap-label-icon);color:var(--text-primary);font-size:var(--text-sm);font-weight:var(--weight-medium);white-space:nowrap}
.ef-sidenav__segment{display:inline-flex;gap:var(--space-0-5);padding:var(--space-0-5);border-radius:var(--radius-full);background:var(--surface-sunken)}
.ef-sidenav__choice .ef-sidenav__option{width:auto;min-width:0;min-height:var(--control-h-sm);padding:0 var(--space-3);justify-content:center;border:1px solid transparent;border-radius:var(--radius-full);background:transparent;color:var(--text-secondary);font-weight:var(--weight-medium);white-space:nowrap;transition:background var(--dur-fast) var(--ease-enter),box-shadow var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
.ef-sidenav__choice .ef-sidenav__option[role=menuitemradio]{padding-inline-start:var(--space-3)}
.ef-sidenav__choice .ef-sidenav__option:focus,.ef-sidenav__choice .ef-sidenav__option[data-highlighted=true]{background:transparent}
@media (hover:hover){.ef-sidenav__choice .ef-sidenav__option:hover{background:transparent}}
@media (hover:hover){.ef-sidenav__choice .ef-sidenav__option[aria-checked=true]:hover{background:var(--surface-card)}}
.ef-sidenav__choice .ef-sidenav__option:focus-visible{box-shadow:var(--focus-ring)}
/* The chosen pill is marked by the lift and the semibold weight, not by colour alone. */
.ef-sidenav__choice .ef-sidenav__option[aria-checked=true],.ef-sidenav__choice .ef-sidenav__option[aria-checked=true]:focus{background:var(--surface-card);border-color:var(--border-strong);box-shadow:var(--shadow-sm);color:var(--text-primary);font-weight:var(--weight-semibold)}
.ef-sidenav__choice .ef-sidenav__option[aria-checked=true]:focus-visible{box-shadow:var(--shadow-sm),var(--focus-ring)}
.ef-sidenav__option .ef-dropdown-menu__indicator{display:none}
.ef-sidenav__logo{object-fit:contain}
/* The brand link (brandHref): the logo, the mark and the name in one link. It repeats the head's own row layout so the brand does not move; the badge and the collapse button stay outside it. */
.ef-sidenav__home{display:flex;align-items:center;gap:var(--space-2);color:inherit;text-decoration:none;border-radius:var(--radius-sm)}
.ef-sidenav__home:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-sidenav__name{font-family:var(--font-display);font-weight:680;letter-spacing:var(--tracking-display);font-size:var(--text-xl)}
.ef-sidenav__mark{display:none;font-family:var(--font-display);font-weight:680;font-size:var(--text-xl);line-height:1}
.ef-sidenav__badge{margin-inline-start:auto}
.ef-sidenav__nav{display:flex;flex-direction:column;gap:var(--space-0-5)}
.ef-sidenav__icon{display:inline-flex;color:inherit}
.ef-sidenav__label{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ef-sidenav__status,.ef-sidenav__sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ef-sidenav[data-collapsed]{width:72px}
.ef-sidenav[data-collapsed] .ef-sidenav__brand{flex-direction:column;justify-content:center;gap:var(--space-2);padding:var(--space-4) 0 var(--space-3)}
.ef-sidenav[data-collapsed] .ef-sidenav__toggle{margin-inline-start:0}
.ef-sidenav[data-collapsed] .ef-sidenav__home{flex-direction:column;justify-content:center;gap:var(--space-2)}
.ef-sidenav[data-collapsed] .ef-sidenav__mark{display:inline}
.ef-sidenav[data-collapsed] .ef-sidenav__logo+.ef-sidenav__mark{display:none}
.ef-sidenav[data-collapsed] .ef-sidenav__item{justify-content:center;gap:0;padding:0}
.ef-sidenav[data-collapsed] .ef-sidenav__name,.ef-sidenav[data-collapsed] .ef-sidenav__brand .ef-sidenav__badge,.ef-sidenav[data-collapsed] .ef-sidenav__label,.ef-sidenav[data-collapsed] .ef-sidenav__count{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ef-sidenav[data-collapsed] .ef-sidenav__item[data-has-count]::after{content:"";position:absolute;inset-block-start:8px;inset-inline-end:12px;width:8px;height:8px;border-radius:var(--radius-full);background:var(--accent-edge)}
.ef-sidenav[data-collapsed] .ef-sidenav__group{height:1px;margin:var(--space-3) var(--space-5);padding:0;overflow:hidden;font-size:0;background:var(--border-default)}
/* coarse pointers get the 44px touch target, like form controls do through --control-h-* */
@media (pointer:coarse){.ef-sidenav__item{height:var(--tap-min)}.ef-sidenav__toggle{width:var(--tap-min);height:var(--tap-min)}}
@media (prefers-reduced-motion:reduce){.ef-sidenav[data-ready],.ef-sidenav__toggle{transition:none}}
@media (pointer:coarse){.ef-sidenav__choice .ef-sidenav__option{min-height:var(--tap-min)}}
@media (prefers-reduced-motion:reduce){.ef-sidenav__choice .ef-sidenav__option{transition:none}}
.ef-sidenav__toggle:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-sidenav__item:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { home: 'to the home page', theme: 'Theme', light: 'Light', dark: 'Dark', signOut: 'Sign out', newTab: 'opens in a new tab', collapse: 'Collapse sidebar', expand: 'Expand sidebar' },
  id: { home: 'ke beranda', theme: 'Tema', light: 'Terang', dark: 'Gelap', signOut: 'Keluar', newTab: 'membuka di tab baru', collapse: 'Ciutkan sidebar', expand: 'Perluas sidebar' },
};
// The rail is one stored choice per viewer on this origin: '1' collapsed, '0' expanded.
const COLLAPSE_KEY = 'efolusi-sidenav-collapsed';
// A phone puts the rail in a drawer at full width, so there is nothing to collapse there.
const PHONE = '(max-width:767px)';
const readCollapsed = (key) => {
  try { const v = globalThis.localStorage?.getItem(key); return v === '1' ? true : v === '0' ? false : null; } catch { return null; }
};
const writeCollapsed = (key, collapsed) => {
  try { globalThis.localStorage?.setItem(key, collapsed ? '1' : '0'); } catch { /* storage blocked: the choice lasts until reload */ }
};
// A choice row: a label on the left, two pills on the right. The row is a plain div (no role, no item class, so no ground of its own);
// each pill is a menuitemradio in a labelled group, so the menu's arrows walk through them and a screen reader says "Light, radio, checked".
// A pick keeps the menu open (preventDefault on select), so the person sees the choice take effect.
const stay = (event) => event.preventDefault();
// Radio-group practice: Left and Right move focus between the pills of this row, wrapping inside it; under dir=rtl they swap, like the menu's own submenu keys.
// Focus only: a pick is still Space or Enter. Up, Down, Home, End and typeahead are left to the menu, and a modified arrow is left to the browser.
const betweenPills = (event, rtl) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!step) return;
  const pills = Array.from(event.currentTarget.querySelectorAll('[role=menuitemradio]')).filter((pill) => !pill.disabled);
  const from = pills.indexOf(event.target.closest?.('[role=menuitemradio]'));
  if (from < 0) return;
  event.preventDefault();
  pills[(from + (rtl ? -step : step) + pills.length) % pills.length].focus();
};
function ChoiceRow({ label, icon, value, options, onChange }) {
  const labelId = React.useId();
  const rtl = useDirection() === 'rtl';
  return (
    <div className="ef-sidenav__choice" data-slot="sidenav-menu-choice">
      <span className="ef-sidenav__choice-label" id={labelId}>
        {icon ? <Icon name={icon} size={16} /> : null}
        {label}
      </span>
      <DropdownMenuRadioGroup value={value} onValueChange={(next) => { if (next !== value) onChange?.(next); }} aria-labelledby={labelId} className="ef-sidenav__segment" onKeyDown={(event) => betweenPills(event, rtl)}>
        {options.map((o) => <DropdownMenuRadioItem key={o.value} value={o.value} lang={o.lang} className="ef-sidenav__option" onSelect={stay}>{o.label}</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </div>
  );
}
// A link row: a DropdownMenuItem with an address, so a real anchor (middle press, copy address).
function LinkRow({ row, text }) {
  const { href, label, icon, external } = row;
  return (
    <DropdownMenuItem slot="sidenav-menu-link" href={href ?? ''} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {icon ? <Icon name={icon} size={16} /> : null}
      <span className="ef-sidenav__row-text">{label}</span>
      {external ? (
        <>
          <Icon name={externalLinkGlyph} size={16} className="ef-sidenav__row-end" />
          <span className="ef-sidenav__sr">{`, ${text.newTab}`}</span>
        </>
      ) : null}
    </DropdownMenuItem>
  );
}
// The foot: one account card that opens the account menu above it. Without `account.items` the menu is Theme (Light and Dark radios that close it),
// the product's own items and Sign out. With `account.items` the product declares the rows as data, in order, and Meridian adds no divider of its own.
// The menu is the DropdownMenu, so arrows, Escape and focus return come from it.
function AccountFoot({ account, collapsed, lang, labels, menuItems, onSignOut }) {
  const text = { ...(LABELS[lang] || LABELS.en), ...labels };
  const [announce, setAnnounce] = React.useState('');
  const { shown, set } = useThemeState((next) => setAnnounce(`${text.theme}: ${text[next]}`));
  const [open, setOpen] = React.useState(false);
  const [minWidth, setMinWidth] = React.useState(0);
  const cardRef = React.useRef(null);
  const rows = account.items;
  // A menu opens on its checked item. Here a choice row is one row among others, so the menu opens on its FIRST row: the chosen pill
  // when that row is a choice, the row itself otherwise. Only the first focus after opening is moved; the arrow order is the DOM order.
  const fresh = React.useRef(false);
  const landOnFirstRow = (event) => {
    if (!fresh.current) return;
    fresh.current = false;
    if (!rows) return;
    const first = event.currentTarget.querySelector('[role^=menuitem]:not(:disabled,[data-disabled=true])');
    const land = first?.closest('.ef-sidenav__choice')?.querySelector('.ef-sidenav__option[aria-checked=true]') ?? first;
    if (land !== event.target) land?.focus();
  };
  // The card's width goes to the panel as a custom property through the CSSOM (a style attribute is not allowed in a component).
  const floor = (node) => { if (node && minWidth) node.style.setProperty('--ef-sidenav-menu-min', `${minWidth}px`); };
  // The menu is at least as wide as the card it opens from (216px in the rail, the drawer's width on a phone).
  // A press on the card while the menu is open already is not an opening: the next focus stays where it goes.
  const change = (next) => { fresh.current = next && !open; setOpen(next); if (next) setMinWidth(Math.round(cardRef.current?.getBoundingClientRect().width || 0)); };
  const theme = (row, key) => (
    <ChoiceRow key={key} label={row.label ?? text.theme} icon={shown === 'dark' ? moonGlyph : sunGlyph} value={shown}
      options={[{ value: 'light', label: text.light }, { value: 'dark', label: text.dark }]}
      onChange={(next) => { set(next); row.onChange?.(next); }} />
  );
  const legacyTheme = (
    <>
      <DropdownMenuLabel>{text.theme}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={shown} onValueChange={set}>
        <DropdownMenuRadioItem value="light">{text.light}</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="dark">{text.dark}</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
    </>
  );
  const product = (menuItems || []).map((it) => (
    <DropdownMenuItem key={it.id} href={it.href} onSelect={it.onSelect}>
      {it.icon ? <Icon name={it.icon} size={16} /> : null}
      <span>{it.label}</span>
    </DropdownMenuItem>
  ));
  const signOut = onSignOut ? (
    <DropdownMenuItem onSelect={onSignOut}>
      <Icon name={logOutGlyph} size={16} />
      <span>{text.signOut}</span>
    </DropdownMenuItem>
  ) : null;
  return (
    <div className="ef-sidenav__foot" data-slot="sidenav-foot">
      <DropdownMenu open={open} onOpenChange={change}>
        <DropdownMenuTrigger asChild>
          <AccountCard ref={cardRef} interactive name={account.name} email={account.email} image={account.image} compact={collapsed} />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" sideOffset={8} className="ef-sidenav__menu" ref={floor} onFocus={landOnFirstRow}>
          {rows ? (
            <>
              {rows.map((row, i) => {
                const key = row.id ?? `${row.kind}-${i}`;
                if (row.kind === 'text') return <DropdownMenuLabel key={key} slot="sidenav-menu-text" className="ef-sidenav__menu-text" title={row.label}>{row.label}</DropdownMenuLabel>;
                if (row.kind === 'theme') return theme(row, key);
                if (row.kind === 'choice') return <ChoiceRow key={key} {...row} />;
                if (row.kind === 'link') return <LinkRow key={key} row={row} text={text} />;
                if (row.kind === 'divider') return <DropdownMenuSeparator key={key} />;
                return null;
              })}
              {product}
              {signOut}
            </>
          ) : (
            <>
              {legacyTheme}
              {product}
              {signOut && product.length ? <DropdownMenuSeparator /> : null}
              {signOut}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="ef-sidenav__status" role="status">{announce}</span>
    </div>
  );
}
// A row of the rail: a button, or a real anchor when the item has an address. A press that opens another tab or window leaves this page as it is,
// so it is not a change here. A link hands its event over, so a router can take the navigation (event.preventDefault()).
// A refused address leaves a disabled link that does nothing, as in the menus.
const railRow = (it, onChange) => {
  if (it.href === undefined) return { type: 'button', onClick: () => onChange?.(it.id) };
  const href = safeHref(it.href, { tel: true });
  if (href === undefined) return { role: 'link', 'aria-disabled': true, 'data-disabled': 'true' };
  return { href, onClick: (event) => { if (!opensElsewhere(event)) onChange?.(it.id, event); } };
};
export function SideNav({ brand = 'Meridian', brandBadge, brandHref, logoSrc, groups, value, onChange, collapsed: collapsedProp, defaultCollapsed = false, onCollapsedChange, collapsible = true, storageKey = COLLAPSE_KEY, account, menuItems, onSignOut, lang = 'en', labels, style, className, id, ...rest }) {
  injectEfCss('ef-css-sidenav', CSS);
  const railId = React.useId();
  const controlled = collapsedProp !== undefined;
  const [own, setOwn] = React.useState(defaultCollapsed);
  const [phone, setPhone] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  // Read the stored choice and the phone query before the first paint, then allow the width to animate only after
  // that frame: a restored rail is already at its width when it appears and never slides into place.
  useIsoLayoutEffect(() => {
    if (!controlled && storageKey) {
      const stored = readCollapsed(storageKey);
      if (stored !== null) setOwn(stored);
    }
    const mq = globalThis.matchMedia?.(PHONE);
    const sync = () => setPhone(!!mq?.matches);
    sync();
    mq?.addEventListener?.('change', sync);
    const frame = (cb) => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(cb) : setTimeout(cb, 16));
    frame(() => frame(() => setReady(true)));
    return () => mq?.removeEventListener?.('change', sync);
  }, []);
  const collapsed = controlled ? !!collapsedProp : own && !phone;
  const toggle = () => {
    const next = !collapsed;
    if (!controlled) {
      setOwn(next);
      if (storageKey) writeCollapsed(storageKey, next);
    }
    onCollapsedChange?.(next);
  };
  const showToggle = collapsible && !phone && (!controlled || !!onCollapsedChange);
  const text = { ...(LABELS[lang] || LABELS.en), ...labels };
  const railTip = (label, side = 'right') => (collapsed ? <TooltipContent side={side}>{label}</TooltipContent> : null);
  const homeHref = safeHref(brandHref);
  const homeName = `${brand}, ${text.home}`;
  const brandMark = (
    <>
      {logoSrc ? <img src={logoSrc} alt="" width={30} height={16} className="ef-sidenav__logo" /> : null}
      <span className="ef-sidenav__mark" aria-hidden="true">{brand.slice(0, 1)}</span>
      <span className="ef-sidenav__name">{brand}</span>
    </>
  );
  return (
    <aside {...rest} id={id || railId} data-collapsed={collapsed ? '' : undefined} data-ready={ready ? '' : undefined} className={`ef-sidenav${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-sidenav__brand">
        {homeHref ? (
          <Tooltip open={collapsed ? undefined : false}>
            <TooltipTrigger asChild>
              <a className="ef-sidenav__home" href={homeHref} aria-label={homeName}>
                {brandMark}
              </a>
            </TooltipTrigger>
            {railTip(homeName)}
          </Tooltip>
        ) : brandMark}
        {brandBadge ? <Badge variant="brand" className="ef-sidenav__badge">{brandBadge}</Badge> : null}
        {showToggle ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className="ef-sidenav__toggle" aria-expanded={!collapsed} aria-controls={id || railId} aria-label={collapsed ? text.expand : text.collapse} onClick={toggle}>
                <span className="ef-sidenav__icon"><Icon name={panelLeftGlyph} size={16} /></span>
              </button>
            </TooltipTrigger>
            <TooltipContent side={collapsed ? 'right' : 'bottom'}>{collapsed ? text.expand : text.collapse}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
      {groups.map((g, gi) => (
        <React.Fragment key={gi}>
          {g.label ? <div className="ef-sidenav__group">{g.label}</div> : null}
          <nav className="ef-sidenav__nav">
            {g.items.map(it => {
              const Row = it.href === undefined ? 'button' : 'a';
              return (
              <Tooltip key={it.id} open={collapsed ? undefined : false}>
                <TooltipTrigger asChild>
                  <Row {...railRow(it, onChange)} aria-current={value === it.id ? 'page' : undefined} data-has-count={it.badge != null ? '' : undefined} className={`ef-sidenav__item${value === it.id ? ' ef-sidenav__item--on' : ''}`}>
                    <span className="ef-sidenav__icon"><Icon name={it.icon} size={16} /></span>
                    <span className="ef-sidenav__label">{it.label}</span>
                    {it.badge != null ? <Badge variant={value === it.id ? 'default' : 'secondary'} className={`ef-sidenav__count${value === it.id ? ' ef-badge--accent' : ''}`}>{it.badge}</Badge> : null}
                  </Row>
                </TooltipTrigger>
                {typeof it.label === 'string' || typeof it.label === 'number' ? railTip(it.label) : null}
              </Tooltip>
              );
            })}
          </nav>
        </React.Fragment>
      ))}
      {account ? <AccountFoot account={account} collapsed={collapsed} lang={lang} labels={labels} menuItems={menuItems} onSignOut={onSignOut} /> : null}
    </aside>
  );
}
