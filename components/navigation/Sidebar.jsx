'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, mergeRefs, safeHref, labelsFor } from '../runtime/runtime.jsx';
import { useScrollLock, useEscapeLayer, escapeLayerContext } from '../overlay/Portal.jsx';
import { panelLeftGlyph } from '../runtime/glyphs.jsx';

const CSS = `
.ef-sidebar-provider{--sidebar-width:16rem;--sidebar-width-icon:3rem;position:relative;display:flex;min-height:100%;width:100%;background:var(--surface-page);color:var(--text-primary)}
.ef-sidebar{position:relative;flex:0 0 var(--sidebar-width);width:var(--sidebar-width);min-height:100%;transition:flex-basis var(--dur-base) var(--ease-enter),width var(--dur-base) var(--ease-enter)}
.ef-sidebar__panel{position:absolute;inset-block:0;inset-inline-start:0;z-index:30;display:flex;width:var(--sidebar-width);flex-direction:column;border-inline-end:1px solid var(--border-default);background:var(--surface-card);color:var(--text-primary);transition:width var(--dur-base) var(--ease-enter),transform var(--dur-base) var(--ease-enter)}
.ef-sidebar[data-side=right] .ef-sidebar__panel{inset-inline-start:auto;inset-inline-end:0;border-inline-end:0;border-inline-start:1px solid var(--border-default)}
.ef-sidebar[data-variant=floating] .ef-sidebar__panel{inset-block:8px;border:1px solid transparent;border-radius:var(--radius-lg);background:var(--surface-elevated);box-shadow:var(--shadow-elevated)}
.ef-sidebar[data-variant=floating] .ef-sidebar-menu-badge{border:1px solid var(--border-default)}
.ef-sidebar[data-side=left][data-variant=floating] .ef-sidebar__panel{inset-inline-start:8px}.ef-sidebar[data-side=right][data-variant=floating] .ef-sidebar__panel{inset-inline-end:8px}
.ef-sidebar[data-state=collapsed][data-collapsible=offcanvas]{flex-basis:0;width:0}.ef-sidebar[data-state=collapsed][data-collapsible=offcanvas] .ef-sidebar__panel{transform:translateX(calc(-100% - 10px))}
[dir=rtl] .ef-sidebar[data-state=collapsed][data-collapsible=offcanvas] .ef-sidebar__panel,.ef-sidebar[data-side=right][data-state=collapsed][data-collapsible=offcanvas] .ef-sidebar__panel{transform:translateX(calc(100% + 10px))}
[dir=rtl] .ef-sidebar[data-side=right][data-state=collapsed][data-collapsible=offcanvas] .ef-sidebar__panel{transform:translateX(calc(-100% - 10px))}
.ef-sidebar[data-state=collapsed][data-collapsible=icon]{flex-basis:var(--sidebar-width-icon);width:var(--sidebar-width-icon)}.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar__panel{width:var(--sidebar-width-icon)}
.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar__collapse-hide{display:none}.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar-menu-button{justify-content:center;padding-inline:0}.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar-menu-button>span:not(.ef-sidebar-menu-button__icon){display:none}
.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar-input,.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar-menu-action,.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar-menu-badge,.ef-sidebar[data-state=collapsed][data-collapsible=icon] .ef-sidebar-menu-sub{display:none}
.ef-sidebar-header,.ef-sidebar-footer{display:flex;flex-direction:column;gap:var(--space-2);padding:var(--space-2)}.ef-sidebar-content{display:flex;min-height:0;flex:1;flex-direction:column;gap:var(--space-2);overflow:auto;overscroll-behavior:contain}
.ef-sidebar-group{position:relative;display:flex;min-width:0;flex-direction:column;padding:var(--space-2)}.ef-sidebar-group-label{display:flex;height:32px;align-items:center;padding-inline:var(--space-2);color:var(--text-muted);font-size:var(--text-xs);font-weight:var(--weight-medium)}
.ef-sidebar-group-action{position:absolute;inset-block-start:12px;inset-inline-end:12px;display:inline-flex;width:var(--control-h-xs);height:var(--control-h-xs);align-items:center;justify-content:center;border:0;border-radius:var(--radius-sm);background:transparent;color:var(--text-secondary);cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}@media (hover:hover){.ef-sidebar-group-action:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-sidebar-group-content{width:100%;font-size:var(--text-sm)}.ef-sidebar-menu,.ef-sidebar-menu-sub{display:flex;min-width:0;flex-direction:column;gap:var(--space-0-5);margin:0;padding:0;list-style:none}.ef-sidebar-menu-item,.ef-sidebar-menu-sub-item{position:relative;min-width:0}
.ef-sidebar-menu-button,.ef-sidebar-menu-sub-button{display:flex;width:100%;min-width:0;align-items:center;gap:var(--gap-label-icon);border:0;border-radius:var(--radius-sm);background:transparent;color:var(--text-secondary);font:inherit;text-align:start;text-decoration:none;cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter);transition:background-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}.ef-sidebar-menu-button{height:32px;padding-inline:var(--space-2)}.ef-sidebar-menu-button[data-size=sm]{height:var(--control-h-sm);font-size:var(--text-xs)}.ef-sidebar-menu-button[data-size=lg]{height:40px}.ef-sidebar-menu-button[data-active=true],.ef-sidebar-menu-sub-button[data-active=true]{background:var(--surface-sunken);color:var(--text-primary);text-decoration:none}@media (hover:hover){.ef-sidebar-menu-button:hover,.ef-sidebar-menu-sub-button:hover{background:var(--surface-sunken);color:var(--text-primary);text-decoration:none}}.ef-sidebar-menu-button:focus-visible,.ef-sidebar-menu-sub-button:focus-visible,.ef-sidebar-group-action:focus-visible,.ef-sidebar-trigger:focus-visible,.ef-sidebar-rail:focus-visible{outline:0;box-shadow:var(--focus-ring)}
.ef-sidebar-menu-button__icon{display:inline-flex;flex:0 0 auto}.ef-sidebar-menu-action{position:absolute;inset-block-start:4px;inset-inline-end:4px;display:inline-flex;width:var(--control-h-xs);height:var(--control-h-xs);align-items:center;justify-content:center;border:0;border-radius:var(--radius-sm);background:transparent;color:var(--text-muted);cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter),opacity var(--dur-fast) var(--ease-enter)}@media (hover:hover){.ef-sidebar-menu-action:hover{background:var(--surface-raised);color:var(--text-primary)}}
/* Revealed by a pointer that can hover; shown at rest where nothing hovers, so a touch user can reach the item menu. */
@media (hover:hover){.ef-sidebar-menu-action[data-show-on-hover=true]{opacity:0}.ef-sidebar-menu-item:hover>.ef-sidebar-menu-action[data-show-on-hover=true],.ef-sidebar-menu-item:focus-within>.ef-sidebar-menu-action[data-show-on-hover=true],.ef-sidebar-menu-action[data-show-on-hover=true]:focus-visible{opacity:1}}
@media (hover:none),(pointer:coarse){.ef-sidebar-menu-action[data-show-on-hover=true]{opacity:1}}
.ef-sidebar-menu-badge{position:absolute;inset-block-start:7px;inset-inline-end:8px;min-width:20px;padding-inline:var(--space-1);border-radius:var(--radius-full);background:var(--surface-sunken);color:var(--text-muted);font-size:10px;line-height:18px;text-align:center;pointer-events:none}
.ef-sidebar-menu-sub{margin-inline-start:var(--space-4);padding:var(--space-1) 0 var(--space-1) var(--space-3);border-inline-start:1px solid var(--border-default)}.ef-sidebar-menu-sub-button{min-height:28px;padding:var(--space-1) var(--space-2);font-size:var(--text-xs)}
.ef-sidebar-input{width:100%;height:32px;padding-inline:var(--space-3);border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface-sunken);color:var(--text-primary);font:inherit;font-size:var(--text-sm)}.ef-sidebar-input:focus-visible{outline:0;box-shadow:var(--focus-ring)}
.ef-sidebar-separator{height:1px;margin:var(--space-1) var(--space-2);border:0;background:var(--border-default)}.ef-sidebar-skeleton{width:72%;height:32px;border-radius:var(--radius-sm);background:var(--surface-sunken)}.ef-sidebar-skeleton--icon{width:84%}
.ef-sidebar-inset{position:relative;display:flex;min-width:0;flex:1;flex-direction:column;background:var(--surface-page)}.ef-sidebar-trigger{display:inline-flex;width:32px;height:32px;align-items:center;justify-content:center;border:0;border-radius:var(--radius-sm);background:transparent;color:var(--text-secondary);cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}@media (hover:hover){.ef-sidebar-trigger:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-sidebar-rail{position:absolute;inset-block:0;inset-inline-end:-6px;z-index:40;width:12px;border:0;background:transparent;cursor:ew-resize}@media (hover:hover){.ef-sidebar-rail:hover:after{content:"";position:absolute;inset-block:0;inset-inline-start:5px;width:2px;background:var(--border-strong)}}
.ef-sidebar[data-side=right] .ef-sidebar-rail{inset-inline-end:auto;inset-inline-start:-6px}
.ef-sidebar-mobile-backdrop{position:fixed;inset:0;z-index:49;padding:0;border:0;background:var(--overlay-backdrop)}.ef-sidebar-mobile{position:fixed;inset-block:0;z-index:50;display:flex;width:min(var(--sidebar-width),calc(100vw - 48px));flex-direction:column;background:var(--surface-card);box-shadow:var(--shadow-lg)}.ef-sidebar-mobile[data-side=left]{inset-inline-start:0}.ef-sidebar-mobile[data-side=right]{inset-inline-end:0}
@media(max-width:767px){.ef-sidebar:not([data-collapsible=none]){display:none}.ef-sidebar-provider{min-height:100%}}
@media(min-width:768px){.ef-sidebar-mobile-backdrop,.ef-sidebar-mobile{display:none}}
@media(prefers-reduced-motion:reduce){.ef-sidebar,.ef-sidebar__panel{transition:none}}
/* coarse pointers get the 44px touch target, like form controls do through --control-h-* */
@media (pointer:coarse){.ef-sidebar-menu-button,.ef-sidebar-menu-button[data-size=sm],.ef-sidebar-menu-button[data-size=lg]{height:var(--tap-min)}.ef-sidebar-menu-sub-button{min-height:var(--tap-min)}.ef-sidebar-input{height:var(--tap-min)}.ef-sidebar-trigger{width:var(--tap-min);height:var(--tap-min)}.ef-sidebar-group-action,.ef-sidebar-menu-action{width:var(--tap-min);height:var(--tap-min);inset-block-start:0;inset-inline-end:0}}
.ef-sidebar-group-action:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-sidebar-menu-button:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-sidebar-menu-sub-button:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-sidebar-menu-action:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-sidebar-trigger:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;

const SidebarContext = React.createContext(null);
// Cmd/Ctrl+B is "bold" in every text field and rich-text editor; the sidebar
// shortcut must not take it from them.
const EDITABLE = 'input,textarea,select,[contenteditable]:not([contenteditable="false"])';
const isEditable = target => !!(target && target.closest && target.closest(EDITABLE));
const join = (...parts) => parts.filter(Boolean).join(' ');

function compose(render, fallback, props, ref, children) {
  if (React.isValidElement(render)) return React.cloneElement(render, { ...props, ...render.props, ref: mergeRefs(ref, render.ref), className: join(props.className, render.props.className), children: render.props.children ?? children });
  return React.createElement(fallback, { ...props, ref }, children);
}
// An address safeHref refused leaves a render element that is a component (a router's Link) with nothing to draw: Next's Link throws without an
// href. Such an item is the plain button it would be with no address; a plain element (`<a />`) is kept and just gets no href.
function linkRender(render, rawHref, href) {
  return href || rawHref == null || !React.isValidElement(render) || typeof render.type === 'string' ? render : undefined;
}

export function useSidebar() {
  const value = React.useContext(SidebarContext);
  if (!value) throw new Error('useSidebar must be used within SidebarProvider.');
  return value;
}

const LABELS = {
  en: { label: 'Sidebar', close: 'Close sidebar', toggle: 'Toggle sidebar' },
  id: { label: 'Sidebar', close: 'Tutup sidebar', toggle: 'Buka atau tutup sidebar' },
};
const wordsOf = (context) => context?.text ?? LABELS.en;
export const SidebarProvider = React.forwardRef(function SidebarProvider({ defaultOpen = true, open: controlledOpen, onOpenChange, lang = 'en', labels, style, className, children, ...props }, ref) {
  injectEfCss('ef-css-sidebar', CSS);
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const [openMobile, setOpenMobile] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = React.useCallback((next) => {
    const value = typeof next === 'function' ? next(open) : next;
    if (controlledOpen === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  }, [controlledOpen, onOpenChange, open]);
  const toggleSidebar = React.useCallback(() => isMobile ? setOpenMobile(value => !value) : setOpen(value => !value), [isMobile, setOpen]);
  React.useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(query.matches);
    update(); query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  React.useEffect(() => {
    const onKeyDown = event => {
      if (typeof event.key === 'string' && event.key.toLowerCase() === 'b' && (event.metaKey || event.ctrlKey) && !isEditable(event.target)) { event.preventDefault(); toggleSidebar(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSidebar]);
  const text = React.useMemo(() => labelsFor(LABELS, lang, labels), [lang, labels]);
  const context = React.useMemo(() => ({ state: open ? 'expanded' : 'collapsed', open, setOpen, openMobile, setOpenMobile, isMobile, toggleSidebar, text }), [open, setOpen, openMobile, isMobile, toggleSidebar, text]);
  return <SidebarContext.Provider value={context}><div {...props} ref={ref} data-slot="sidebar-wrapper" style={style} className={join('ef-sidebar-provider', className)}>{children}</div></SidebarContext.Provider>;
});

export const Sidebar = React.forwardRef(function Sidebar({ side = 'left', variant = 'sidebar', collapsible = 'offcanvas', dir, className, children, ...props }, ref) {
  const context = useSidebar();
  const common = { 'data-side': side, 'data-variant': variant, 'data-collapsible': collapsible, 'data-state': context.state };
  return <>
    <aside {...props} {...common} ref={ref} dir={dir} data-slot="sidebar" className={join('ef-sidebar', className)}><div data-slot="sidebar-container" className="ef-sidebar__panel">{children}</div></aside>
    {context.openMobile ? <MobileSidebarPanel common={common} dir={dir} label={props['aria-label'] || wordsOf(context).label} closeLabel={wordsOf(context).close} onClose={() => context.setOpenMobile(false)}>{children}</MobileSidebarPanel> : null}
  </>;
});

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// The off-canvas sidebar on a phone covers the page behind a backdrop, so it
// behaves as a modal dialog: focus moves in, Tab stays in, the page does not
// scroll, and closing returns focus to whatever opened it. Escape goes through
// the shared layer stack, so a menu, popover or dialog opened inside the panel
// closes first and the panel only on the next press.
function MobileSidebarPanel({ common, dir, label, closeLabel, onClose, children }) {
  const panelRef = React.useRef(null);
  useScrollLock(true);
  const layer = useEscapeLayer(true, event => { event.preventDefault(); onClose(); });
  React.useEffect(() => {
    const previous = document.activeElement;
    const panel = panelRef.current;
    (panel?.querySelector(FOCUSABLE) || panel)?.focus();
    return () => { if (previous && previous.isConnected && previous.focus) previous.focus(); };
  }, []);
  const keydown = event => {
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    // focus inside a portaled child layer (a popover) is that layer's business
    if (layer.children > 0 && !panelRef.current?.contains(document.activeElement)) return;
    const items = Array.from(panelRef.current?.querySelectorAll(FOCUSABLE) || []);
    if (!items.length) { event.preventDefault(); return; }
    const index = items.indexOf(document.activeElement);
    if (event.shiftKey && index <= 0) { event.preventDefault(); items[items.length - 1].focus(); }
    else if (!event.shiftKey && (index < 0 || index === items.length - 1)) { event.preventDefault(); items[0].focus(); }
  };
  return <>
    <button type="button" className="ef-sidebar-mobile-backdrop" aria-label={closeLabel} tabIndex={-1} onClick={onClose} />
    <aside {...common} ref={panelRef} dir={dir} data-mobile="true" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className="ef-sidebar-mobile" onKeyDown={keydown}><escapeLayerContext.Provider value={layer}>{children}</escapeLayerContext.Provider></aside>
  </>;
}

export const SidebarTrigger = React.forwardRef(function SidebarTrigger({ render, className, onClick, children, ...props }, ref) { const context = useSidebar(); const click = event => { onClick?.(event); if (!event.defaultPrevented) context.toggleSidebar(); }; return compose(render, 'button', { ...props, type: render ? undefined : 'button', 'data-slot': 'sidebar-trigger', 'aria-label': props['aria-label'] || wordsOf(context).toggle, 'aria-expanded': context.isMobile ? context.openMobile : context.open, className: join('ef-sidebar-trigger', className), onClick: click }, ref, children || <Icon name={panelLeftGlyph} size={20} />); });
export const SidebarRail = React.forwardRef(function SidebarRail({ className, onClick, ...props }, ref) { const context = useSidebar(); return <button {...props} ref={ref} type="button" data-slot="sidebar-rail" aria-label={props['aria-label'] || wordsOf(context).toggle} tabIndex={-1} className={join('ef-sidebar-rail', className)} onClick={event => { onClick?.(event); if (!event.defaultPrevented) context.toggleSidebar(); }} />; });

function region(name, tag, base) { return React.forwardRef(function SidebarRegion({ className, ...props }, ref) { return React.createElement(tag, { ...props, ref, 'data-slot': name, className: join(base, className) }); }); }
export const SidebarInset = region('sidebar-inset', 'main', 'ef-sidebar-inset');
export const SidebarHeader = region('sidebar-header', 'div', 'ef-sidebar-header');
export const SidebarFooter = region('sidebar-footer', 'div', 'ef-sidebar-footer');
export const SidebarContent = region('sidebar-content', 'div', 'ef-sidebar-content');
export const SidebarGroup = region('sidebar-group', 'div', 'ef-sidebar-group');
export const SidebarGroupContent = region('sidebar-group-content', 'div', 'ef-sidebar-group-content');
export const SidebarMenu = region('sidebar-menu', 'ul', 'ef-sidebar-menu');
export const SidebarMenuItem = region('sidebar-menu-item', 'li', 'ef-sidebar-menu-item');
export const SidebarMenuSub = region('sidebar-menu-sub', 'ul', 'ef-sidebar-menu-sub');
export const SidebarMenuSubItem = region('sidebar-menu-sub-item', 'li', 'ef-sidebar-menu-sub-item');

export const SidebarInput = React.forwardRef(function SidebarInput({ className, ...props }, ref) { return <input {...props} ref={ref} data-slot="sidebar-input" className={join('ef-sidebar-input', className)} />; });
export const SidebarSeparator = React.forwardRef(function SidebarSeparator({ className, ...props }, ref) { return <hr {...props} ref={ref} data-slot="sidebar-separator" className={join('ef-sidebar-separator', className)} />; });
export const SidebarGroupLabel = React.forwardRef(function SidebarGroupLabel({ render, className, children, ...props }, ref) { return compose(render, 'div', { ...props, 'data-slot': 'sidebar-group-label', className: join('ef-sidebar-group-label', 'ef-sidebar__collapse-hide', className) }, ref, children); });
export const SidebarGroupAction = React.forwardRef(function SidebarGroupAction({ render, className, children, ...props }, ref) { return compose(render, 'button', { ...props, type: render ? undefined : 'button', 'data-slot': 'sidebar-group-action', className: join('ef-sidebar-group-action', 'ef-sidebar__collapse-hide', className) }, ref, children); });

export const SidebarMenuButton = React.forwardRef(function SidebarMenuButton({ render, href: rawHref, isActive = false, size = 'default', tooltip, className, children, ...props }, ref) { const href = safeHref(rawHref); const as = linkRender(render, rawHref, href); const fallback = href ? 'a' : 'button'; const label = tooltip && typeof tooltip === 'string' ? tooltip : undefined; return compose(as, fallback, { ...props, href, type: fallback === 'button' && !as ? 'button' : undefined, title: props.title || label, 'aria-current': props['aria-current'] || (href && isActive ? 'page' : undefined), 'data-slot': 'sidebar-menu-button', 'data-active': isActive ? 'true' : 'false', 'data-size': size, className: join('ef-sidebar-menu-button', className) }, ref, children); });
export const SidebarMenuAction = React.forwardRef(function SidebarMenuAction({ render, showOnHover = false, className, children, ...props }, ref) { return compose(render, 'button', { ...props, type: render ? undefined : 'button', 'data-slot': 'sidebar-menu-action', 'data-show-on-hover': showOnHover ? 'true' : 'false', className: join('ef-sidebar-menu-action', className) }, ref, children); });
export const SidebarMenuBadge = region('sidebar-menu-badge', 'span', 'ef-sidebar-menu-badge');
export const SidebarMenuSubButton = React.forwardRef(function SidebarMenuSubButton({ render, href: rawHref, isActive = false, size = 'md', className, children, ...props }, ref) { const href = safeHref(rawHref); const as = linkRender(render, rawHref, href); const fallback = href ? 'a' : 'button'; return compose(as, fallback, { ...props, href, type: fallback === 'button' && !as ? 'button' : undefined, 'data-slot': 'sidebar-menu-sub-button', 'data-active': isActive ? 'true' : 'false', 'data-size': size, className: join('ef-sidebar-menu-sub-button', className) }, ref, children); });
export const SidebarMenuSkeleton = React.forwardRef(function SidebarMenuSkeleton({ showIcon = false, className, ...props }, ref) { return <div {...props} ref={ref} data-slot="sidebar-menu-skeleton" aria-hidden="true" className={join('ef-sidebar-skeleton', showIcon && 'ef-sidebar-skeleton--icon', className)} />; });
