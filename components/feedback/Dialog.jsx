'use client';
import React from 'react';
import { IconButton } from '../forms/IconButton.jsx';
import { injectEfCss, mergeRefs, styleRefUnder, useIsoLayoutEffect, usePresence, labelsFor } from '../runtime/runtime.jsx';
import { Portal, useEscapeLayer, useScrollLock, escapeLayerContext, useHydrated } from '../overlay/Portal.jsx';
import { xGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-dialog__overlay{position:fixed;inset:0;z-index:var(--z-overlay);display:flex;align-items:center;justify-content:center;padding:var(--space-6);background:var(--overlay-scrim);animation:ef-fade var(--dur-base) var(--ease-enter)}
:where(.ef-dialog__content){position:relative}
.ef-dialog__content{width:100%;max-width:440px;max-height:min(85vh,720px);overflow:auto;border:1px solid var(--border-default);border-radius:var(--radius-lg);background:var(--surface-card);box-shadow:var(--shadow-xl);animation:ef-pop var(--dur-modal) var(--ease-enter)}
.ef-dialog__content:focus-visible{outline:2px solid var(--focus-ring-color);outline-offset:2px;box-shadow:var(--focus-ring),var(--shadow-xl)}.ef-dialog__close{position:absolute;inset-block-start:var(--space-3);inset-inline-end:var(--space-3)}
.ef-dialog__header{display:flex;flex-direction:column;gap:var(--space-2);padding:var(--space-6) var(--space-6) 0;padding-inline-end:calc(var(--space-3) + var(--control-h-sm) + var(--space-4))}
.ef-dialog__title{margin:0;font-family:var(--font-display);font-size:var(--text-xl);font-weight:var(--weight-bold);line-height:var(--leading-tight);letter-spacing:var(--tracking-tight);color:var(--text-primary)}
.ef-dialog__description{font-size:var(--text-md);line-height:var(--leading-relaxed);color:var(--text-secondary)}
.ef-dialog__body{padding:var(--space-4) var(--space-6) var(--space-6)}.ef-dialog__typed{margin-top:var(--space-4)}.ef-dialog__footer{display:flex;flex-direction:column-reverse;gap:var(--space-2);padding:var(--space-4) var(--space-6);border-top:1px solid var(--border-default);background:var(--surface-subtle)}
@media(min-width:480px){.ef-dialog__footer{flex-direction:row;flex-wrap:wrap;justify-content:flex-end}}
@keyframes ef-fade{from{opacity:0}}@keyframes ef-pop{from{opacity:0;transform:scale(var(--motion-enter-scale-lg)) translateY(6px)}}
/* Exit (MD121): the panel leaves over --dur-slow, the scrim lets go over --dur-fast. The scrim animates its colour, not its opacity, so the panel inside it stays visible for its whole exit. */
@keyframes ef-fade-out{to{background-color:transparent}}@keyframes ef-pop-out{to{opacity:0;transform:scale(var(--motion-enter-scale-lg)) translateY(6px)}}
.ef-dialog__overlay[data-state="closed"],.ef-dialog__content[data-state="closed"]{animation:ef-reduce-fade-out var(--dur-fast) var(--ease-exit) forwards;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.ef-dialog__overlay[data-state="closed"]{animation:ef-fade-out var(--dur-fast) var(--ease-exit) forwards}.ef-dialog__content[data-state="closed"]{animation:ef-pop-out var(--dur-slow) var(--ease-exit) forwards}}
@media (prefers-reduced-motion:reduce){.ef-dialog__overlay,.ef-dialog__content{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}}
`;
const DialogContext = React.createContext(null);
const FOCUSABLE = 'button,[href],input,select,textarea,[tabindex]';
// what Tab can actually reach: not disabled, not taken out with tabindex=-1, not hidden
const tabbable = root => [...root.querySelectorAll(FOCUSABLE)].filter(x => !x.disabled && x.tabIndex >= 0 && !x.closest('[hidden]'));
function cx(base, className) { return base + (className ? ` ${className}` : ''); }
function compose(first, second) { return e => { if (first) first(e); if (!e.defaultPrevented && second) second(e); }; }

export function Dialog({ open: controlled, defaultOpen = false, onOpenChange, children }) {
  injectEfCss('ef-css-dialog', CSS);
  const [internal, setInternal] = React.useState(defaultOpen);
  const titleId = React.useId();
  const descriptionId = React.useId();
  // Closed while React hydrates server HTML (the server rendered no portal),
  // open right after, so effects keyed on it run with the panel present.
  const open = useHydrated() && (controlled === undefined ? internal : controlled);
  const setOpen = React.useCallback(next => { if (controlled === undefined) setInternal(next); onOpenChange?.(next); }, [controlled, onOpenChange]);
  // the id of the Description actually rendered, so aria-describedby never points at nothing
  const [describedBy, setDescribedBy] = React.useState(undefined);
  const value = React.useMemo(() => ({ open, setOpen, titleId, descriptionId, describedBy, setDescribedBy }), [open, setOpen, titleId, descriptionId, describedBy]);
  return <DialogContext.Provider value={value}>{children}</DialogContext.Provider>;
}

export const DialogTrigger = React.forwardRef(function DialogTrigger({ asChild = false, children, onClick, slot = 'dialog-trigger', ...rest }, ref) {
  const ctx = React.useContext(DialogContext);
  const props = { ...rest, 'data-slot': slot, onClick: compose(onClick, () => ctx && ctx.setOpen(true)) };
  if (asChild) { const child = React.Children.only(children); return React.cloneElement(child, { ...props, ref: mergeRefs(ref, child.ref), className: child.props.className }); }
  return <button {...props} ref={ref} type={rest.type || 'button'}>{children}</button>;
});
export function DialogPortal({ children, container }) { return <Portal container={container}>{children}</Portal>; }
export const DialogOverlay = React.forwardRef(function DialogOverlay({ className, onMouseDown, slot = 'dialog-overlay', ...rest }, ref) {
  const ctx = React.useContext(DialogContext);
  return <div {...rest} ref={ref} data-slot={slot} className={cx('ef-dialog__overlay', className)} onMouseDown={compose(onMouseDown, e => { if (e.target === e.currentTarget && ctx) ctx.setOpen(false); })} />;
});
export const DialogClose = React.forwardRef(function DialogClose({ asChild = false, children, onClick, slot = 'dialog-close', ...rest }, ref) {
  const ctx = React.useContext(DialogContext); const props = { ...rest, 'data-slot': slot, onClick: compose(onClick, () => ctx && ctx.setOpen(false)) };
  if (asChild) { const child = React.Children.only(children); return React.cloneElement(child, { ...props, ref: mergeRefs(ref, child.ref), className: child.props.className }); }
  return <button {...props} ref={ref} type={rest.type || 'button'}>{children}</button>;
});
const LABELS = {
  en: { close: 'Close' },
  id: { close: 'Tutup' },
};
export const DialogContent = React.forwardRef(function DialogContent({ children, className, style, width = 440, showCloseButton = true, closeLabel, lang = 'en', onEscapeKeyDown, overlayProps, overlayRef, slot = 'dialog-content', ...rest }, ref) {
  const ctx = React.useContext(DialogContext); const panelRef = React.useRef(null); const previous = React.useRef(null);
  // the overlay is the outermost node, so it is the one kept mounted while the exit runs
  const rootRef = React.useRef(null); const { present, state } = usePresence(!!(ctx && ctx.open), rootRef);
  React.useEffect(() => { if (!ctx || !ctx.open) return; previous.current = document.activeElement; const panel = panelRef.current; const first = panel && tabbable(panel)[0]; (first || panel).focus(); return () => previous.current && previous.current.focus && previous.current.focus(); }, [ctx && ctx.open]);
  useScrollLock(!!(ctx && ctx.open));
  const layer = useEscapeLayer(!!(ctx && ctx.open), e => { if (onEscapeKeyDown) onEscapeKeyDown(e); if (!e.defaultPrevented) ctx.setOpen(false); });
  React.useEffect(() => { if (!ctx || !ctx.open) return; const key = e => { if (e.key !== 'Tab' || e.defaultPrevented) return; if (layer.children > 0 && !panelRef.current.contains(document.activeElement)) return; const f = tabbable(panelRef.current); if (!f.length) return e.preventDefault(); const i=f.indexOf(document.activeElement); if (e.shiftKey && i<=0) { e.preventDefault(); f[f.length-1].focus(); } else if (!e.shiftKey && (i<0 || i===f.length-1)) { e.preventDefault(); f[0].focus(); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [ctx && ctx.open]);
  if (!ctx || !present) return null;
  return <DialogPortal><DialogOverlay {...overlayProps} ref={mergeRefs(overlayRef, rootRef)} data-state={state}><div {...rest} ref={mergeRefs(ref, panelRef, styleRefUnder({ 'max-width': width }, style))} data-slot={slot} data-state={state} role="dialog" aria-modal="true" aria-labelledby={rest['aria-label'] ? undefined : ctx.titleId} aria-describedby={rest['aria-describedby'] ?? ctx.describedBy} tabIndex={-1} className={cx('ef-dialog__content', className)} style={style}><escapeLayerContext.Provider value={layer}>{children}</escapeLayerContext.Provider>{showCloseButton ? <div className="ef-dialog__close"><IconButton icon={xGlyph} label={closeLabel ?? labelsFor(LABELS, lang).close} size="sm" onClick={() => ctx.setOpen(false)} /></div> : null}</div></DialogOverlay></DialogPortal>;
});
export const DialogHeader = React.forwardRef(function DialogHeader({ className, slot = 'dialog-header', ...rest }, ref) { return <div {...rest} ref={ref} data-slot={slot} className={cx('ef-dialog__header', className)} />; });
export const DialogFooter = React.forwardRef(function DialogFooter({ className, slot = 'dialog-footer', ...rest }, ref) { return <div {...rest} ref={ref} data-slot={slot} data-wrap-buttons="" className={cx('ef-dialog__footer', className)} />; });
export const DialogTitle = React.forwardRef(function DialogTitle({ className, id, slot = 'dialog-title', ...rest }, ref) { const ctx=React.useContext(DialogContext); return <h2 {...rest} ref={ref} id={id || (ctx && ctx.titleId)} data-slot={slot} className={cx('ef-dialog__title', className)} />; });
export const DialogDescription = React.forwardRef(function DialogDescription({ className, id, slot = 'dialog-description', ...rest }, ref) {
  const ctx = React.useContext(DialogContext); const resolved = id || (ctx && ctx.descriptionId); const register = ctx && ctx.setDescribedBy;
  useIsoLayoutEffect(() => { if (!register) return; register(resolved); return () => register(undefined); }, [register, resolved]);
  return <div {...rest} ref={ref} id={resolved} data-slot={slot} className={cx('ef-dialog__description', className)} />;
});
