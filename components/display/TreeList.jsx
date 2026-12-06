'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, styleRef } from '../runtime/runtime.jsx';
const CSS = `
.ef-tree__spacer{width:13px;flex:none}
.ef-tree__label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ef-tree{display:flex;flex-direction:column;gap:1px;font-size:var(--text-sm)}
.ef-tree__row{display:flex;align-items:center;gap:var(--space-2);height:30px;padding:0 var(--space-2);border:none;border-radius:var(--radius-sm);background:none;cursor:pointer;text-align:start;font-family:var(--font-sans);font-size:var(--text-sm);color:var(--text-secondary);width:100%;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
.ef-tree__row{padding-inline-start:calc(8px + var(--ef-tree-depth, 0) * 18px)}
@media (hover:hover){.ef-tree__row:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-tree__row--sel{background:var(--accent-subtle);color:var(--accent-subtle-fg);font-weight:var(--weight-semibold)}
@media (hover:hover){.ef-tree__row--sel:hover{background:var(--accent-subtle);color:var(--accent-subtle-fg)}}
.ef-tree__row:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-tree__chev{display:inline-flex;color:var(--text-muted);transition:transform var(--dur-fast) var(--ease-enter);flex:none}
.ef-tree__chev--open{transform:rotate(90deg)}
.ef-tree__icon{display:inline-flex;flex:none;color:var(--text-muted)}
.ef-tree__row--sel .ef-tree__icon{color:inherit}
.ef-tree__count{margin-inline-start:auto;font-family:var(--font-mono);font-size:var(--text-2xs);color:var(--text-muted)}
@media (pointer:coarse){.ef-tree__row{min-height:var(--tap-min)}}
/* pressed (MD-M1): one step deeper than hover, never on a disabled control */
.ef-tree__row:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
function Node({ node, depth, open, sel, toggle, select }) {
  const kids = node.children || [];
  const isOpen = open.includes(node.id);
  return (
    <React.Fragment>
      <button type="button" className={`ef-tree__row${sel === node.id ? ' ef-tree__row--sel' : ''}`} ref={styleRef({ '--ef-tree-depth': String(depth) })}
        aria-expanded={kids.length ? isOpen : undefined} aria-current={sel === node.id ? 'true' : undefined}
        onClick={() => { if (kids.length) toggle(node.id); select(node.id, node); }}>
        {kids.length ? <span className={`ef-tree__chev${isOpen ? ' ef-tree__chev--open' : ''}`}><Icon name="chevron-right" size={12} /></span> : <span className="ef-tree__spacer"></span>}
        {node.icon ? <span className="ef-tree__icon"><Icon name={node.icon} size={16} /></span> : null}
        <span className="ef-tree__label">{node.label}</span>
        {node.count != null ? <span className="ef-tree__count">{node.count}</span> : null}
      </button>
      {isOpen && kids.map(k => <Node key={k.id} node={k} depth={depth + 1} open={open} sel={sel} toggle={toggle} select={select} />)}
    </React.Fragment>
  );
}
export function TreeList({ nodes, value, onChange, defaultOpen, style, className, ...rest }) {
  injectEfCss('ef-css-tree', CSS);
  const [open, setOpen] = React.useState(defaultOpen || nodes.filter(n => n.children).map(n => n.id));
  const [innerSel, setInnerSel] = React.useState(null);
  const sel = value != null ? value : innerSel;
  const toggle = id => setOpen(o => o.includes(id) ? o.filter(x => x !== id) : [...o, id]);
  const select = (id, node) => { if (value == null) setInnerSel(id); onChange?.(id, node); };
  return (
    // Plain disclosure buttons, not role="tree": a tree promises treeitems and
    // arrow-key navigation, which this list does not implement.
    <div {...rest} className={`ef-tree${className ? ' ' + className : ''}`} style={style}>
      {nodes.map(n => <Node key={n.id} node={n} depth={0} open={open} sel={sel} toggle={toggle} select={select} />)}
    </div>
  );
}
