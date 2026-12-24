'use client';
import React from 'react';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { checkGlyph, chevronDownGlyph, listTodoGlyph, loaderCircleGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-todo{border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);font-family:var(--font-sans)}
.ef-todo__head{display:flex;align-items:center;gap:var(--space-2);width:100%;padding:var(--space-3) var(--space-4);border:none;background:none;cursor:pointer;text-align:start;font-family:inherit;transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-todo__head:focus-visible{outline:none;box-shadow:var(--focus-ring);border-radius:var(--radius-md)}
.ef-todo__glyph{display:inline-flex;color:var(--text-muted)}
.ef-todo__title{flex:1;min-width:0;font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-todo__count{font-size:var(--text-xs);color:var(--text-muted);font-variant-numeric:tabular-nums}
.ef-todo__chev{display:inline-flex;color:var(--text-muted);transition:transform var(--dur-base) var(--ease-enter)}
.ef-todo--open .ef-todo__chev{transform:rotate(180deg)}
.ef-todo__body{display:grid;grid-template-rows:0fr;transition:grid-template-rows var(--dur-base) var(--ease-enter)}
.ef-todo--open .ef-todo__body{grid-template-rows:1fr}
.ef-todo__clip{overflow:hidden;min-height:0}
.ef-todo__list{list-style:none;margin:0;padding:0 var(--space-2) var(--space-2)}
.ef-todo__item{display:flex;align-items:flex-start;gap:var(--space-3);padding:var(--space-2) var(--space-2);font-size:var(--text-md);border-radius:var(--radius-sm)}
.ef-todo__mark{position:relative;flex:none;width:var(--icon-md);height:var(--icon-md);margin-top:var(--space-0-5);border-radius:50%;border:1px solid var(--border-strong);display:inline-flex;align-items:center;justify-content:center;transition:background var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter)}
.ef-todo__item--progress .ef-todo__mark{border-color:transparent;color:var(--text-primary)}
.ef-todo__item--done .ef-todo__mark{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast)}
.ef-todo__spin{display:inline-flex;animation:ef-todo-spin var(--dur-spin) linear infinite}
@keyframes ef-todo-spin{to{transform:rotate(360deg)}}
.ef-todo__text{min-width:0;color:var(--text-primary);line-height:1.55;transition:color var(--dur-fast) var(--ease-enter)}
.ef-todo__item--done .ef-todo__text{color:var(--text-muted);text-decoration:line-through}
.ef-todo__head:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { title: 'Tasks' },
  id: { title: 'Tugas' },
};
export function Todo({ title, lang = 'en', items = [], defaultOpen = true, style, className, ...rest }) {
  injectEfCss('ef-css-todo', CSS);
  const [open, setOpen] = React.useState(!!defaultOpen);
  const done = items.filter(i => i.status === 'done').length;
  return (
    <div {...rest} className={`ef-todo${open ? ' ef-todo--open' : ''}${className ? ' ' + className : ''}`} style={style}>
      <button type="button" className="ef-todo__head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="ef-todo__glyph"><Icon name={listTodoGlyph} size={16} /></span>
        <span className="ef-todo__title">{title ?? labelsFor(LABELS, lang).title}</span>
        <span className="ef-todo__count">{done}/{items.length}</span>
        <span className="ef-todo__chev"><Icon name={chevronDownGlyph} size={16} /></span>
      </button>
      <div className="ef-todo__body"><div className="ef-todo__clip">
        <ul className="ef-todo__list">
          {items.map((it, i) => {
            const st = it.status || 'pending';
            return (
              <li key={i} className={`ef-todo__item ef-todo__item--${st}`}>
                <span className="ef-todo__mark" aria-hidden="true">
                  {st === 'progress' ? <span className="ef-todo__spin"><Icon name={loaderCircleGlyph} size={16} /></span> : null}
                  {st === 'done' ? <Icon name={checkGlyph} size={12} strokeWidth={3} /> : null}
                </span>
                <span className="ef-todo__text">{it.label}</span>
              </li>
            );
          })}
        </ul>
      </div></div>
    </div>
  );
}
