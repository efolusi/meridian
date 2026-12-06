'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
const CSS = `
.ef-suggestions{display:flex;flex-wrap:wrap;gap:var(--space-2)}
.ef-suggestion{display:inline-flex;align-items:center;gap:var(--gap-label-icon);padding:var(--space-2) var(--space-3);border:1px solid var(--border-strong);border-radius:var(--radius-full);background:var(--surface-card);cursor:pointer;font-family:var(--font-sans);font-size:var(--text-md);color:var(--text-secondary);transition:color var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter),background var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-suggestion:hover{color:var(--text-primary);border-color:var(--text-muted);background:var(--surface-subtle)}}
.ef-suggestion:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-suggestion__icon{display:inline-flex;color:var(--text-muted)}
/* pressed (MD-M1): one step deeper than hover, never on a disabled control */
.ef-suggestion:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
export function Suggestions({ items = [], onSelect, style, className, ...rest }) {
  injectEfCss('ef-css-suggestions', CSS);
  return (
    <div {...rest} className={`ef-suggestions${className ? ' ' + className : ''}`} style={style}>
      {items.map((it, i) => {
        const label = typeof it === 'string' ? it : it.label;
        const icon = typeof it === 'string' ? null : it.icon;
        return (
          <button key={i} type="button" className="ef-suggestion" onClick={() => onSelect?.(label, i)}>
            {icon ? <span className="ef-suggestion__icon"><Icon name={icon} size={16} /></span> : null}
            {label}
          </button>
        );
      })}
    </div>
  );
}
