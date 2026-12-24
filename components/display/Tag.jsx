'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { xGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-tag{display:inline-flex;align-items:center;gap:var(--gap-label-icon);height:26px;padding:0 var(--space-3);border-radius:var(--press-radius,var(--radius-sm));background:transparent;border:1px solid var(--border-strong);color:var(--text-secondary);font-family:var(--font-sans);font-size:var(--text-sm);font-weight:var(--weight-medium);white-space:nowrap;transition:background var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter)}
.ef-tag--interactive{cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-tag--interactive:hover{background:var(--surface-sunken);border-color:var(--sand-400)}}
.ef-tag--interactive:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-tag:has(.ef-tag__x){padding-block:var(--space-0-5);padding-inline-end:var(--space-0-5)}
.ef-tag__body{display:inline-flex;align-items:center;gap:var(--space-2);border:none;background:transparent;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer;border-radius:var(--press-radius,var(--radius-sm));transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-tag__body:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-tag__x{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;margin:0;border:none;border-radius:var(--press-radius,var(--radius-sm));background:transparent;color:var(--text-muted);cursor:pointer;padding:0;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-tag__x:hover{background:var(--sand-200);color:var(--text-primary)}}
.ef-tag__x:focus-visible{outline:none;box-shadow:var(--focus-ring)}
@media (pointer:coarse){.ef-tag__x{position:relative}.ef-tag__x::after{content:'';position:absolute;inset:calc((20px - var(--tap-min)) / 2)}}
.ef-tag--interactive:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-tag__body:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-tag__x:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { remove: 'Remove' },
  id: { remove: 'Hapus' },
};
export function Tag({ icon, onRemove, onClick, lang = 'en', labels, children, style, className, ...rest }) {
  injectEfCss('ef-css-tag', CSS);
  const body = (
    <React.Fragment>
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </React.Fragment>
  );
  const removeBtn = onRemove
    ? <button type="button" className="ef-tag__x" aria-label={labelsFor(LABELS, lang, labels).remove} onClick={e => { e.stopPropagation(); onRemove(e); }}><Icon name={xGlyph} size={12} /></button>
    : null;
  // A clickable tag has to be a real button, or the keyboard never reaches it.
  // With onRemove present the root cannot be one (interactive content must not
  // nest), so the label becomes an inner button beside the remove button.
  if (onClick && !onRemove) {
    return (
      <button type="button" className={`ef-tag ef-tag--interactive${className ? ' ' + className : ''}`} onClick={onClick} style={style} {...rest}>
        {body}
      </button>
    );
  }
  if (onClick) {
    return (
      <span className={`ef-tag ef-tag--interactive${className ? ' ' + className : ''}`} style={style} {...rest}>
        <button type="button" className="ef-tag__body" onClick={onClick}>{body}</button>
        {removeBtn}
      </span>
    );
  }
  return (
    <span className={`ef-tag${className ? ' ' + className : ''}`} style={style} {...rest}>
      {body}
      {removeBtn}
    </span>
  );
}
