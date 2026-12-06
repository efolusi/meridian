'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, styleRef } from '../runtime/runtime.jsx';
const CSS = `
.ef-tilegroup{display:grid;grid-template-columns:repeat(var(--ef-tile-columns,3),minmax(0,1fr));gap:var(--space-3)}
.ef-tile{overflow-wrap:break-word;position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:var(--space-2);padding:var(--space-4);border:1px solid var(--border-strong);border-radius:var(--radius-md);background:var(--surface-card);cursor:pointer;text-align:start;font-family:var(--font-sans);color:var(--text-primary);transition:border-color var(--dur-fast) var(--ease-enter),background var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-tile:hover:not(:disabled){border-color:var(--sand-400)}}
.ef-tile:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-tile:disabled{opacity:.45;cursor:not-allowed}
.ef-tile--on{border-color:var(--accent-edge);box-shadow:inset 0 0 0 1px var(--accent-edge)}
.ef-tile__icon{display:inline-flex;color:var(--text-secondary)}
.ef-tile--on .ef-tile__icon{color:var(--text-primary)}
.ef-tile__title,.ef-tile__desc{max-width:100%}
.ef-tile__title{font-size:var(--text-md);font-weight:var(--weight-semibold)}
.ef-tile__desc{font-size:var(--text-sm);color:var(--text-muted);line-height:1.45}
.ef-tile__check{position:absolute;top:12px;inset-inline-end:12px;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:var(--radius-full);background:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-edge);color:var(--accent-contrast);opacity:0;transform:scale(.6);transition:opacity var(--dur-fast) var(--ease-enter),transform var(--dur-base) var(--ease-enter)}
.ef-tile--on .ef-tile__check{opacity:1;transform:scale(1)}
/* pressed (MD-M1): one step deeper than hover, never on a disabled control */
.ef-tile:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
export function ButtonTile({ icon, title, description, selected, disabled, onClick, type = 'button', style, className, ...rest }) {
  injectEfCss('ef-css-tile', CSS);
  return (
    <button {...rest} type={type} className={`ef-tile${selected ? ' ef-tile--on' : ''}${className ? ' ' + className : ''}`} disabled={disabled} aria-pressed={!!selected} onClick={onClick} style={style}>
      {icon ? <span className="ef-tile__icon"><Icon name={icon} size={20} /></span> : null}
      <span className="ef-tile__title">{title}</span>
      {description ? <span className="ef-tile__desc">{description}</span> : null}
      <span className="ef-tile__check"><Icon name="check" size={12} strokeWidth={3} /></span>
    </button>
  );
}
export function ButtonTileGroup({ columns = 3, children, style, className, ...rest }) {
  injectEfCss('ef-css-tile', CSS);
  return <div {...rest} className={`ef-tilegroup${className ? ' ' + className : ''}`} style={style} ref={styleRef({ '--ef-tile-columns': String(columns) })}>{children}</div>;
}
