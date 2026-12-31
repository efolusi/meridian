'use client';
import React from 'react';
import { injectEfCss, menuLink, mergeRefs, openingItem, opensElsewhere, styleRefUnder, useIsoLayoutEffect, usePresence } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { Portal, useAnchoredStyle, useHydrated } from './Portal.jsx';
import { useDirection } from '../display/Direction.jsx';
import { checkGlyph, chevronRightGlyph, circleGlyph } from '../runtime/glyphs.jsx';

const CSS = `
.ef-dropdown-menu__content{position:fixed;min-width:128px;max-height:calc(100vh - 16px);overflow:auto;background:color-mix(in srgb,var(--material-tint) calc(var(--material-thick) * 100%),transparent);-webkit-backdrop-filter:blur(var(--material-blur-thick)) saturate(var(--material-saturate));backdrop-filter:blur(var(--material-blur-thick)) saturate(var(--material-saturate));color:var(--text-primary);border:1px solid var(--border-strong);border-radius:var(--radius-md);box-shadow:var(--shadow-md);padding:var(--space-1);z-index:var(--z-popover);animation:ef-dropdown-menu-in var(--dur-base) var(--ease-enter),ef-dropdown-menu-fade var(--dur-fast) var(--ease-enter)}
@keyframes ef-dropdown-menu-in{from{transform:translate(var(--ef-enter-x,0px),var(--ef-enter-y,0px)) scale(var(--motion-enter-scale-sm))}}
@keyframes ef-dropdown-menu-fade{from{opacity:0}}
@keyframes ef-dropdown-menu-out{to{opacity:0;transform:translate(var(--ef-enter-x,0px),var(--ef-enter-y,0px)) scale(var(--motion-enter-scale-sm))}}
.ef-dropdown-menu__content[data-state="closed"]{animation:ef-reduce-fade-out var(--dur-fast) var(--ease-exit) forwards;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.ef-dropdown-menu__content[data-state="closed"]{animation:ef-dropdown-menu-out var(--dur-fast) var(--ease-exit) forwards}}
.ef-dropdown-menu__content[data-side=bottom]{transform-origin:top}
.ef-dropdown-menu__content[data-side=top]{transform-origin:bottom}
.ef-dropdown-menu__content[data-side=left]{transform-origin:right}
.ef-dropdown-menu__content[data-side=right]{transform-origin:left}
.ef-dropdown-menu__content[data-side=bottom]{--ef-enter-y:calc(-1 * var(--shift-sm))}.ef-dropdown-menu__content[data-side=top]{--ef-enter-y:var(--shift-sm)}.ef-dropdown-menu__content[data-side=left]{--ef-enter-x:var(--shift-sm)}.ef-dropdown-menu__content[data-side=right]{--ef-enter-x:calc(-1 * var(--shift-sm))}
.ef-dropdown-menu__item{position:relative;display:flex;align-items:center;gap:var(--gap-label-icon);width:100%;min-height:32px;padding:var(--space-2) var(--space-2);border:0;border-radius:var(--radius-sm);outline:0;background:transparent;color:var(--text-primary);font:inherit;font-size:var(--text-sm);line-height:1.35;text-align:start;white-space:nowrap;cursor:pointer;user-select:none;transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-dropdown-menu__item:focus,.ef-dropdown-menu__item[data-highlighted=true],.ef-dropdown-menu__item[data-state=open]{background:var(--surface-sunken)}@media (hover:hover){.ef-dropdown-menu__item:hover{background:var(--surface-sunken)}}
/* the tint alone is ~1.1:1 against the panel; keyboard focus needs a 3:1 ring */
.ef-dropdown-menu__item:focus-visible{box-shadow:inset 0 0 0 2px var(--focus-ring-color)}
.ef-dropdown-menu__item:disabled,.ef-dropdown-menu__item[data-disabled=true]{pointer-events:none;opacity:.5}
.ef-dropdown-menu__item[data-inset=true],.ef-dropdown-menu__label[data-inset=true]{padding-inline-start:var(--space-8)}
/* a checkbox or radio item draws its mark in the start gutter (8px in, 14px wide); the text starts after it */
.ef-dropdown-menu__item[role=menuitemcheckbox],.ef-dropdown-menu__item[role=menuitemradio]{padding-inline-start:var(--space-8)}
.ef-dropdown-menu__item[role=menuitemradio] .ef-dropdown-menu__indicator svg{fill:currentColor}
/* selected is told apart from highlighted by more than the mark: the highlight is a fill (and a ring from the keyboard), the selected item is also semibold */
.ef-dropdown-menu__item[aria-checked=true]{font-weight:var(--weight-semibold)}
.ef-dropdown-menu__item[data-variant=danger]{color:var(--status-danger-text)}
.ef-dropdown-menu__indicator{position:absolute;inset-inline-start:8px;display:inline-flex;width:14px;align-items:center;justify-content:center}
.ef-dropdown-menu__label{padding:var(--space-2) var(--space-2);color:var(--text-primary);font-size:var(--text-sm);font-weight:var(--weight-medium)}
.ef-dropdown-menu__separator{height:1px;margin:var(--space-1) calc(-1 * var(--space-1));background:var(--border-default)}
.ef-dropdown-menu__shortcut{margin-inline-start:auto;color:var(--text-muted);font-size:var(--text-xs);letter-spacing:.08em}
.ef-dropdown-menu__chevron{display:inline-flex;margin-inline-start:auto;color:var(--text-muted)}
[dir=rtl] .ef-dropdown-menu__chevron{transform:scaleX(-1)}
/* coarse pointers get the 44px touch target, like form controls do through --control-h-* */
@media (pointer:coarse){.ef-dropdown-menu__item{min-height:var(--tap-min)}}
@media (prefers-reduced-motion:reduce){.ef-dropdown-menu__content{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}}
.ef-dropdown-menu__item:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
/* Forced colours drop the fill of the current row. A menu opened with the pointer puts focus on a row that is not :focus-visible, so the
   row takes a 1px edge; from the keyboard the 2px outline of tokens/base.css wins. The mark of a checked row is currentColor and stays. */
@media (forced-colors:active){.ef-dropdown-menu__item:is(:focus,[data-highlighted=true],[data-state=open]){outline:1px solid Highlight}}
`;

const RootCtx = React.createContext(null);
const SubCtx = React.createContext(null);
const RadioCtx = React.createContext(null);
const join = (...values) => values.filter(Boolean).join(' ');
const compose = (theirs, ours) => event => { theirs?.(event); if (!event.defaultPrevented) ours?.(event); };

function menuItems(node) {
  return node ? Array.from(node.querySelectorAll('[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]')).filter(item => !item.disabled && item.dataset.disabled !== 'true') : [];
}

// Submenus portal to their own host, so a pointerdown inside one is outside the
// root panel's DOM subtree. Every panel of one menu carries the same id.
function insideMenu(target, id) {
  for (let node = target; node; node = node.parentNode) if (node.dataset && node.dataset.efMenu === id) return true;
  return false;
}

function focusRelative(node, direction, loop = true) {
  const items = menuItems(node);
  if (!items.length) return;
  const current = items.indexOf(document.activeElement);
  const raw = Math.max(0, current) + direction;
  const index = direction === 'first' ? 0 : direction === 'last' ? items.length - 1 : loop ? (raw + items.length) % items.length : Math.max(0, Math.min(items.length - 1, raw));
  items[index]?.focus();
}

function useMenuKeyboard(ref, close, { sub = false, loop = true, rtl = false } = {}) {
  return event => {
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      focusRelative(ref.current, event.key === 'ArrowDown' ? 1 : -1, loop);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      focusRelative(ref.current, event.key === 'Home' ? 'first' : 'last');
    } else if (event.key === 'Escape' || (sub && event.key === (rtl ? 'ArrowRight' : 'ArrowLeft'))) {
      event.preventDefault();
      close?.();
    } else if (event.key.length === 1 && /\S/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const items = menuItems(ref.current);
      const start = Math.max(0, items.indexOf(document.activeElement));
      const key = event.key.toLocaleLowerCase();
      for (let offset = 1; offset <= items.length; offset += 1) {
        const item = items[(start + offset) % items.length];
        if ((item.textContent || '').trim().toLocaleLowerCase().startsWith(key)) {
          event.preventDefault();
          item.focus();
          break;
        }
      }
    }
  };
}

export function DropdownMenu({ open: controlled, defaultOpen = false, onOpenChange, modal = true, children }) {
  injectEfCss('ef-css-dropdown-menu', CSS);
  const [inner, setInner] = React.useState(defaultOpen);
  // Closed while React hydrates server HTML (the server rendered no portal),
  // open right after, so effects keyed on it run with the panel present.
  const open = useHydrated() && (controlled !== undefined ? controlled : inner);
  const triggerRef = React.useRef(null);
  const contentRef = React.useRef(null);
  const menuId = React.useId();
  const setOpen = React.useCallback(next => {
    if (controlled === undefined) setInner(next);
    onOpenChange?.(next);
  }, [controlled, onOpenChange]);
  const value = React.useMemo(() => ({ open, setOpen, triggerRef, contentRef, modal, menuId }), [open, setOpen, modal, menuId]);
  return <RootCtx.Provider value={value}>{children}</RootCtx.Provider>;
}

export const DropdownMenuTrigger = React.forwardRef(function DropdownMenuTrigger({ asChild = false, disabled = false, children, slot = 'dropdown-menu-trigger', ...rest }, forwardedRef) {
  const root = React.useContext(RootCtx);
  const toggle = () => { if (!disabled) root?.setOpen(!root.open); };
  const keyboard = event => {
    if (disabled || !['Enter', ' ', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    root?.setOpen(true);
  };
  const props = { ...rest, ref: mergeRefs(forwardedRef, root?.triggerRef), 'data-slot': slot, 'data-state': root?.open ? 'open' : 'closed', 'data-disabled': disabled ? 'true' : undefined, 'aria-haspopup': 'menu', 'aria-expanded': !!root?.open, onClick: compose(rest.onClick, toggle), onKeyDown: compose(rest.onKeyDown, keyboard) };
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, { ...props, ...children.props, ref: mergeRefs(children.ref, props.ref), onClick: compose(children.props.onClick, props.onClick), onKeyDown: compose(children.props.onKeyDown, props.onKeyDown), 'data-slot': props['data-slot'], 'data-state': props['data-state'], 'data-disabled': props['data-disabled'], 'aria-haspopup': 'menu', 'aria-expanded': !!root?.open });
  }
  return <button type="button" {...props}>{children}</button>;
});

export function DropdownMenuPortal({ children, container }) {
  return <Portal container={container}>{children}</Portal>;
}

export const DropdownMenuContent = React.forwardRef(function DropdownMenuContent({ loop = true, align = 'center', side = 'bottom', sideOffset = 4, alignOffset = 0, className, style, onKeyDown, onCloseAutoFocus, children, slot = 'dropdown-menu-content', ...rest }, forwardedRef) {
  const root = React.useContext(RootCtx);
  const rtl = useDirection() === 'rtl';
  const localRef = React.useRef(null);
  const ref = mergeRefs(forwardedRef, localRef, root?.contentRef);
  const fallbackTriggerRef = React.useRef(null);
  const fallbackContentRef = React.useRef(null);
  const { present, state } = usePresence(!!root?.open, localRef);
  const { style: anchored, side: resolvedSide } = useAnchoredStyle(root?.triggerRef ?? fallbackTriggerRef, root?.contentRef ?? fallbackContentRef, { open: present, placement: side, align, offset: sideOffset, crossOffset: alignOffset });
  const close = React.useCallback(() => {
    root?.setOpen(false);
    const event = { defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
    onCloseAutoFocus?.(event);
    if (!event.defaultPrevented) root?.triggerRef.current?.focus?.();
  }, [root, onCloseAutoFocus]);
  const keyboard = useMenuKeyboard(localRef, close, { loop });
  // The panel is visibility:hidden until it is placed (the commit after it opens), and a hidden element cannot take focus, so
  // focus moves in when it turns visible. Without this no item got focus in a browser: arrows and Escape did nothing from the trigger.
  useIsoLayoutEffect(() => { if (root?.open && anchored.visibility !== 'hidden') openingItem(menuItems(localRef.current))?.focus(); }, [root?.open, anchored.visibility]);
  React.useEffect(() => {
    if (!root?.open) return;
    const away = event => { if (!insideMenu(event.target, root.menuId) && !root.triggerRef.current?.contains(event.target)) close(); };
    const blur = () => close();
    document.addEventListener('pointerdown', away);
    window.addEventListener('blur', blur);
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('blur', blur); };
  }, [root?.open, close]);
  if (!present) return null;
  return <DropdownMenuPortal><div dir={rtl ? 'rtl' : undefined} {...rest} ref={mergeRefs(ref, styleRefUnder(anchored, style))} role="menu" data-ef-menu={root.menuId} data-slot={slot} data-state={state} data-side={resolvedSide} data-align={align} className={join('ef-dropdown-menu__content', className)} style={style} onKeyDown={compose(onKeyDown, keyboard)}>{children}</div></DropdownMenuPortal>;
});

export const DropdownMenuGroup = React.forwardRef(function DropdownMenuGroup({ slot = 'dropdown-menu-group', ...props }, ref) {
  return <div {...props} ref={ref} role="group" data-slot={slot} />;
});

export const DropdownMenuLabel = React.forwardRef(function DropdownMenuLabel({ inset = false, className, slot = 'dropdown-menu-label', ...props }, ref) {
  return <div {...props} ref={ref} data-slot={slot} data-inset={inset ? 'true' : undefined} className={join('ef-dropdown-menu__label', className)} />;
});

export const DropdownMenuSeparator = React.forwardRef(function DropdownMenuSeparator({ className, slot = 'dropdown-menu-separator', ...props }, ref) {
  return <div {...props} ref={ref} role="separator" data-slot={slot} className={join('ef-dropdown-menu__separator', className)} />;
});

export const DropdownMenuShortcut = React.forwardRef(function DropdownMenuShortcut({ className, slot = 'dropdown-menu-shortcut', ...props }, ref) {
  return <span {...props} ref={ref} data-slot={slot} className={join('ef-dropdown-menu__shortcut', className)} />;
});

export const DropdownMenuItem = React.forwardRef(function DropdownMenuItem({ inset = false, variant = 'default', disabled = false, href, onSelect, onClick, className, children, slot = 'dropdown-menu-item', ...props }, ref) {
  const root = React.useContext(RootCtx);
  const isLink = href !== undefined;
  const { dead, link } = isLink ? menuLink({ href, ...props }, disabled) : { dead: disabled };
  // On a link row preventDefault() cancels the navigation (a router does that) and the menu still closes; on a button row it keeps the menu open.
  const activate = event => {
    if (dead) { event.preventDefault(); return; }
    onClick?.(event);
    if (event.defaultPrevented && !isLink) return;
    if (!(isLink && opensElsewhere(event))) onSelect?.(event);
    if (isLink || !event.defaultPrevented) root?.setOpen(false);
  };
  const row = { ...props, ref, role: 'menuitem', 'data-slot': slot, 'data-inset': inset ? 'true' : undefined, 'data-variant': variant, 'data-disabled': dead ? 'true' : undefined, className: join('ef-dropdown-menu__item', className), onClick: activate };
  return isLink ? <a {...row} {...link}>{children}</a> : <button {...row} type="button" disabled={disabled}>{children}</button>;
});

export const DropdownMenuCheckboxItem = React.forwardRef(function DropdownMenuCheckboxItem({ checked: controlled, defaultChecked = false, onCheckedChange, disabled = false, onSelect, onClick, className, children, slot = 'dropdown-menu-checkbox-item', ...props }, ref) {
  const root = React.useContext(RootCtx);
  const [inner, setInner] = React.useState(defaultChecked);
  const checked = controlled !== undefined ? controlled : inner;
  const activate = event => { onClick?.(event); if (event.defaultPrevented || disabled) return; const next = !checked; if (controlled === undefined) setInner(next); onCheckedChange?.(next); onSelect?.(event); if (!event.defaultPrevented) root?.setOpen(false); };
  return <button {...props} ref={ref} type="button" role="menuitemcheckbox" aria-checked={checked} disabled={disabled} data-slot={slot} data-state={checked ? 'checked' : 'unchecked'} data-disabled={disabled ? 'true' : undefined} className={join('ef-dropdown-menu__item', className)} onClick={activate}><span className="ef-dropdown-menu__indicator">{checked ? <Icon name={checkGlyph} size={16} /> : null}</span>{children}</button>;
});

export function DropdownMenuRadioGroup({ value: controlled, defaultValue = '', onValueChange, children, slot = 'dropdown-menu-radio-group', ...props }) {
  const [inner, setInner] = React.useState(defaultValue);
  const value = controlled !== undefined ? controlled : inner;
  const setValue = next => { if (controlled === undefined) setInner(next); onValueChange?.(next); };
  return <RadioCtx.Provider value={{ value, setValue }}><div {...props} role="group" data-slot={slot}>{children}</div></RadioCtx.Provider>;
}

export const DropdownMenuRadioItem = React.forwardRef(function DropdownMenuRadioItem({ value, disabled = false, onSelect, onClick, className, children, slot = 'dropdown-menu-radio-item', ...props }, ref) {
  const root = React.useContext(RootCtx);
  const radio = React.useContext(RadioCtx);
  const checked = radio?.value === value;
  const activate = event => { onClick?.(event); if (event.defaultPrevented || disabled) return; radio?.setValue(value); onSelect?.(event); if (!event.defaultPrevented) root?.setOpen(false); };
  return <button {...props} ref={ref} type="button" role="menuitemradio" aria-checked={checked} disabled={disabled} data-slot={slot} data-state={checked ? 'checked' : 'unchecked'} data-disabled={disabled ? 'true' : undefined} className={join('ef-dropdown-menu__item', className)} onClick={activate}><span className="ef-dropdown-menu__indicator">{checked ? <Icon name={circleGlyph} size={8} /> : null}</span>{children}</button>;
});

export function DropdownMenuSub({ open: controlled, defaultOpen = false, onOpenChange, children }) {
  const [inner, setInner] = React.useState(defaultOpen);
  // Closed while React hydrates server HTML (the server rendered no portal),
  // open right after, so effects keyed on it run with the panel present.
  const open = useHydrated() && (controlled !== undefined ? controlled : inner);
  const triggerRef = React.useRef(null);
  const contentRef = React.useRef(null);
  const setOpen = next => { if (controlled === undefined) setInner(next); onOpenChange?.(next); };
  return <SubCtx.Provider value={{ open, setOpen, triggerRef, contentRef }}>{children}</SubCtx.Provider>;
}

export const DropdownMenuSubTrigger = React.forwardRef(function DropdownMenuSubTrigger({ inset = false, disabled = false, className, children, onKeyDown, slot = 'dropdown-menu-sub-trigger', ...props }, forwardedRef) {
  const sub = React.useContext(SubCtx);
  const rtl = useDirection() === 'rtl';
  const keyboard = event => { if (!disabled && event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { event.preventDefault(); sub?.setOpen(true); requestAnimationFrame(() => openingItem(menuItems(sub?.contentRef.current))?.focus()); } };
  return <button {...props} ref={mergeRefs(forwardedRef, sub?.triggerRef)} type="button" role="menuitem" disabled={disabled} data-slot={slot} data-state={sub?.open ? 'open' : 'closed'} data-inset={inset ? 'true' : undefined} data-disabled={disabled ? 'true' : undefined} className={join('ef-dropdown-menu__item', className)} onMouseEnter={() => !disabled && sub?.setOpen(true)} onKeyDown={compose(onKeyDown, keyboard)}>{children}<span className="ef-dropdown-menu__chevron"><Icon name={chevronRightGlyph} size={16} /></span></button>;
});

export const DropdownMenuSubContent = React.forwardRef(function DropdownMenuSubContent({ sideOffset = 4, alignOffset = -4, loop = true, className, style, onKeyDown, children, slot = 'dropdown-menu-sub-content', ...props }, forwardedRef) {
  const sub = React.useContext(SubCtx);
  const root = React.useContext(RootCtx);
  const rtl = useDirection() === 'rtl';
  const localRef = React.useRef(null);
  const fallbackTriggerRef = React.useRef(null);
  const fallbackContentRef = React.useRef(null);
  const { present, state } = usePresence(!!sub?.open, localRef);
  const { style: anchored, side } = useAnchoredStyle(sub?.triggerRef ?? fallbackTriggerRef, sub?.contentRef ?? fallbackContentRef, { open: present, placement: rtl ? 'left' : 'right', align: 'start', offset: sideOffset, crossOffset: alignOffset });
  const close = () => { sub?.setOpen(false); sub?.triggerRef.current?.focus(); };
  const keyboard = useMenuKeyboard(localRef, close, { sub: true, loop, rtl });
  useIsoLayoutEffect(() => { if (sub?.open) openingItem(menuItems(localRef.current))?.focus(); }, [sub?.open]);
  if (!present) return null;
  return <DropdownMenuPortal><div dir={rtl ? 'rtl' : undefined} {...props} ref={mergeRefs(forwardedRef, localRef, sub.contentRef, styleRefUnder(anchored, style))} role="menu" data-ef-menu={root?.menuId} data-slot={slot} data-state={state} data-side={side} className={join('ef-dropdown-menu__content', className)} style={style} onMouseLeave={() => sub.setOpen(false)} onKeyDown={compose(onKeyDown, keyboard)}>{children}</div></DropdownMenuPortal>;
});
