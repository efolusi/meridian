'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../feedback/Tooltip.jsx';
import { injectEfCss } from '../runtime/runtime.jsx';
const CSS = `
.ef-toolbar{display:inline-flex;align-items:center;gap:var(--space-0-5);padding:var(--space-1);background:var(--surface-card);border:1px solid var(--border-strong);border-radius:var(--radius-md)}
.ef-toolbar__btn{display:inline-flex;align-items:center;justify-content:center;gap:var(--space-2);height:var(--control-h-sm);min-width:var(--control-h-sm);padding:0 var(--space-2);border:none;border-radius:var(--radius-xs-plus);background:none;cursor:pointer;color:var(--text-secondary);font-family:var(--font-sans);font-size:var(--text-sm);font-weight:var(--weight-medium);transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter),filter var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-toolbar__btn:hover:not(:disabled){background:var(--surface-sunken);color:var(--text-primary)}}
.ef-toolbar__btn--active{background:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-edge);color:var(--accent-contrast)}
@media (hover:hover){.ef-toolbar__btn--active:hover:not(:disabled){background:var(--accent-hover);color:var(--accent-contrast)}}
.ef-toolbar__btn:disabled{opacity:.4;cursor:not-allowed}
.ef-toolbar__btn:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-toolbar__sep{width:1px;height:18px;background:var(--border-default);margin:0 var(--space-1)}
@media (pointer:coarse){.ef-toolbar__btn{min-width:var(--tap-min);min-height:var(--tap-min)}}
/* The accent edge is an inset shadow, which forced colours drop: an outline in a system colour keeps it. */
@media (forced-colors:active){.ef-toolbar__btn--active{outline:1px solid Highlight}}
/* pressed (MD-M1): one step deeper than hover, never on a disabled control */
.ef-toolbar__btn:not(.ef-toolbar__btn--active):active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-toolbar__btn.ef-toolbar__btn--active:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){filter:brightness(.92)}
`;
export function Toolbar({ items, value, onChange, label, style, className, ...rest }) {
  injectEfCss('ef-css-toolbar', CSS);
  const active = Array.isArray(value) ? value : value != null ? [value] : [];
  return (
    <div {...rest} role="toolbar" aria-label={label} className={`ef-toolbar${className ? ' ' + className : ''}`} style={style}>
      {items.map((it, i) => {
        if (it === 'separator') return <span key={'s' + i} className="ef-toolbar__sep"></span>;
        const btn = (
          <button key={it.id} type="button" disabled={it.disabled} aria-label={it.label ? undefined : it.ariaLabel || it.tip} aria-pressed={active.includes(it.id) || undefined}
            className={`ef-toolbar__btn${active.includes(it.id) ? ' ef-toolbar__btn--active' : ''}`}
            onClick={() => { if (onChange) onChange(it.id); if (it.onClick) it.onClick(); }}>
            {it.icon ? <Icon name={it.icon} size={16} /> : null}
            {it.label || null}
          </button>
        );
        return it.tip ? <Tooltip key={it.id}><TooltipTrigger asChild>{btn}</TooltipTrigger><TooltipContent>{it.tip}</TooltipContent></Tooltip> : btn;
      })}
    </div>
  );
}
