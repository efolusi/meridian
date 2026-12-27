'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, mergeRefs, isElementOfType, styleRefUnder, usePresence } from '../runtime/runtime.jsx';
import { Portal, useAnchoredStyle, useHydrated } from '../overlay/Portal.jsx';
import { checkGlyph, chevronDownGlyph } from '../runtime/glyphs.jsx';

const CSS = `
.ef-select-trigger{display:flex;width:100%;height:var(--control-h-md);align-items:center;justify-content:space-between;gap:var(--gap-label-icon);padding:0 var(--space-3);border:1px solid var(--border-control,var(--border-strong));border-radius:var(--field-radius,var(--radius-sm));background:var(--surface-sunken);color:var(--text-primary);font:inherit;font-size:var(--text-sm);text-align:start;cursor:pointer;transition:border-color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-select-trigger:hover:not(:disabled){border-color:var(--border-control-hover)}}
.ef-select-trigger:focus-visible{outline:none;border-color:var(--focus-ring-color);box-shadow:var(--focus-ring-field)}
.ef-select-trigger:disabled{cursor:not-allowed;opacity:.5}
.ef-select-trigger[aria-invalid="true"]{border-color:var(--status-danger-solid)}
.ef-select-value[data-placeholder]{color:var(--text-muted)}
.ef-select-content{position:fixed;z-index:var(--z-popover);min-width:var(--select-trigger-width);max-height:280px;overflow:auto;padding:var(--space-1);border:1px solid var(--border-strong);border-radius:var(--radius-md);background:var(--surface-card);box-shadow:var(--shadow-md);animation:ef-select-in var(--dur-fast) var(--ease-enter)}
@keyframes ef-select-in{from{opacity:0;transform:translateY(-3px)}}
@keyframes ef-select-out{to{opacity:0;transform:translateY(-3px)}}
.ef-select-content[data-state="closed"]{animation:ef-reduce-fade-out var(--dur-fast) var(--ease-exit) forwards;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.ef-select-content[data-state="closed"]{animation:ef-select-out var(--dur-fast) var(--ease-exit) forwards}}
.ef-select-group{padding:var(--space-0-5) 0}
.ef-select-label{padding:var(--space-2) var(--space-2);color:var(--text-muted);font-size:var(--text-xs);font-weight:var(--weight-semibold)}
.ef-select-item{position:relative;display:flex;width:100%;min-height:32px;align-items:center;padding-block:6px;padding-inline:calc(var(--space-2) + 1px) calc(var(--space-2) + var(--icon-md) + var(--space-2));border:0;border-radius:var(--radius-sm);background:none;color:var(--text-primary);font:inherit;font-size:var(--text-sm);text-align:start;cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-select-item:hover{background:var(--surface-sunken)}}
.ef-select-item:focus-visible,.ef-select-item[data-highlighted]{outline:none;background:var(--surface-sunken);box-shadow:inset 0 0 0 2px var(--focus-ring-color)}
.ef-select-item:disabled{cursor:not-allowed;opacity:.45}
.ef-select-check{position:absolute;inset-inline-end:var(--space-2);display:inline-flex}
.ef-select-separator{height:1px;margin:var(--space-1) var(--space-2);background:var(--border-default)}
/* Touch: fixed-size targets grow to --tap-min; small glyph buttons keep their look and get a centred --tap-min hit area instead. */
@media (pointer:coarse){.ef-select-item{min-height:var(--tap-min)}}
@media (prefers-reduced-motion:reduce){.ef-select-content{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}}
.ef-select-trigger:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-select-item:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const SelectCtx = React.createContext(null);
const itemText = children => typeof children === 'string' || typeof children === 'number' ? String(children) : '';
function collectLabels(children, out = {}) {
  React.Children.forEach(children, child => {
    if (!React.isValidElement(child)) return;
    if (isElementOfType(child, SelectItem)) out[child.props.value] = itemText(child.props.children) || child.props.value;
    if (child.props.children) collectLabels(child.props.children, out);
  });
  return out;
}

export function Select({ value: controlled, defaultValue = '', onValueChange, onOpenChange, open: controlledOpen, defaultOpen = false, disabled = false, name, required, children }) {
  injectEfCss('ef-css-select', CSS);
  const [innerValue, setInnerValue] = React.useState(defaultValue);
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen);
  const value = controlled !== undefined ? controlled : innerValue;
  // Closed while React hydrates server HTML (the server rendered no portal),
  // open right after, so effects keyed on it run with the panel present.
  const open = useHydrated() && (controlledOpen !== undefined ? controlledOpen : innerOpen);
  const triggerRef = React.useRef(null);
  const contentRef = React.useRef(null);
  const declaredLabels = React.useMemo(() => collectLabels(children), [children]);
  const [labels, setLabels] = React.useState(declaredLabels);
  const setOpen = React.useCallback(next => { if (controlledOpen === undefined) setInnerOpen(next); onOpenChange?.(next); }, [controlledOpen, onOpenChange]);
  const choose = React.useCallback((next, label) => { if (controlled === undefined) setInnerValue(next); onValueChange?.(next); setLabels(prev => prev[next] === label ? prev : { ...prev, [next]: label }); setOpen(false); triggerRef.current?.focus(); }, [controlled, onValueChange, setOpen]);
  const register = React.useCallback((next, label) => setLabels(prev => prev[next] === label ? prev : { ...prev, [next]: label }), []);
  const allLabels = { ...declaredLabels, ...labels };
  const ctx = React.useMemo(() => ({ value, open, disabled, labels: allLabels, setOpen, choose, register, triggerRef, contentRef }), [value, open, disabled, allLabels, setOpen, choose, register]);
  React.useEffect(() => {
    if (!open) return;
    const away = event => { if (!triggerRef.current?.contains(event.target) && !contentRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open, setOpen]);
  return <SelectCtx.Provider value={ctx}>{name ? <input type="hidden" name={name} value={value} required={required} /> : null}{children}</SelectCtx.Provider>;
}

export const SelectTrigger = React.forwardRef(function SelectTrigger({ children, className, onClick, onKeyDown, ...props }, ref) {
  const ctx = React.useContext(SelectCtx);
  const key = event => {
    onKeyDown?.(event);
    if (!event.defaultPrevented && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); ctx?.setOpen(true); }
  };
  return <button {...props} ref={mergeRefs(ref, ctx?.triggerRef)} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={!!ctx?.open} disabled={ctx?.disabled || props.disabled} data-slot="select-trigger" className={`ef-select-trigger${className ? ` ${className}` : ''}`} onClick={event => { onClick?.(event); if (!event.defaultPrevented) ctx?.setOpen(!ctx.open); }} onKeyDown={key}>{children}<Icon name={chevronDownGlyph} size={16} /></button>;
});

export function SelectValue({ placeholder, children, className }) {
  const ctx = React.useContext(SelectCtx);
  const shown = children ?? ctx?.labels[ctx?.value];
  return <span data-slot="select-value" data-placeholder={shown ? undefined : ''} className={`ef-select-value${className ? ` ${className}` : ''}`}>{shown || placeholder}</span>;
}

export const SelectContent = React.forwardRef(function SelectContent({ children, className, position, align = 'start', sideOffset = 5, onKeyDown, style, ...props }, ref) {
  const ctx = React.useContext(SelectCtx);
  const { present, state } = usePresence(!!ctx?.open, ctx?.contentRef);
  const { style: anchored } = useAnchoredStyle(ctx?.triggerRef, ctx?.contentRef, { open: present, placement: 'bottom', align, offset: sideOffset });
  React.useEffect(() => {
    if (!ctx?.open) return;
    requestAnimationFrame(() => {
      const selected = ctx.contentRef.current?.querySelector('[aria-selected="true"]');
      const first = ctx.contentRef.current?.querySelector('[role="option"]:not(:disabled)');
      (selected || first)?.focus();
    });
  }, [ctx?.open]);
  if (!present) return null;
  const key = event => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const items = [...event.currentTarget.querySelectorAll('[role="option"]:not(:disabled)')];
    const index = items.indexOf(document.activeElement);
    if (event.key === 'Escape') { event.preventDefault(); ctx.setOpen(false); ctx.triggerRef.current?.focus(); }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus(); }
    else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); items[event.key === 'Home' ? 0 : items.length - 1]?.focus(); }
    else if (event.key === 'Tab') ctx.setOpen(false);
    else if (event.key.length === 1 && /\S/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const query = event.key.toLocaleLowerCase();
      const match = items.slice(index + 1).concat(items.slice(0, index + 1)).find(item => (item.textContent || '').trim().toLocaleLowerCase().startsWith(query));
      if (match) { event.preventDefault(); match.focus(); }
    }
  };
  return <Portal><div {...props} ref={mergeRefs(ref, ctx.contentRef, styleRefUnder({ ...anchored, '--select-trigger-width': `${ctx.triggerRef.current?.offsetWidth || 160}px` }, style))} role="listbox" data-slot="select-content" data-state={state} data-position={position} className={`ef-select-content${className ? ` ${className}` : ''}`} style={style} onKeyDown={key}>{children}</div></Portal>;
});

export const SelectGroup = React.forwardRef(function SelectGroup({ className, ...props }, ref) { return <div {...props} ref={ref} role="group" data-slot="select-group" className={`ef-select-group${className ? ` ${className}` : ''}`} />; });
export const SelectLabel = React.forwardRef(function SelectLabel({ className, ...props }, ref) { return <div {...props} ref={ref} data-slot="select-label" className={`ef-select-label${className ? ` ${className}` : ''}`} />; });
export const SelectSeparator = React.forwardRef(function SelectSeparator({ className, ...props }, ref) { return <div {...props} ref={ref} role="separator" data-slot="select-separator" className={`ef-select-separator${className ? ` ${className}` : ''}`} />; });

export const SelectItem = React.forwardRef(function SelectItem({ value, disabled = false, children, className, onClick, ...props }, ref) {
  const ctx = React.useContext(SelectCtx);
  const label = itemText(children) || value;
  React.useEffect(() => { ctx?.register(value, label); }, [ctx?.register, value, label]);
  const selected = ctx?.value === value;
  return <button {...props} ref={ref} type="button" role="option" aria-selected={selected} disabled={disabled} data-slot="select-item" className={`ef-select-item${className ? ` ${className}` : ''}`} onClick={event => { onClick?.(event); if (!event.defaultPrevented) ctx?.choose(value, label); }}>{children}{selected ? <span className="ef-select-check"><Icon name={checkGlyph} size={16} /></span> : null}</button>;
});
