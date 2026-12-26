'use client';
import React from 'react';
import { injectEfCss, mergeRefs } from '../runtime/runtime.jsx';

const CSS = `
.ef-badge{display:inline-flex;align-items:center;justify-content:center;gap:var(--gap-label-icon-sm);height:20px;padding:0 var(--space-2);border:1px solid transparent;border-radius:var(--press-radius,var(--radius-full));font-size:var(--text-xs);font-weight:var(--weight-medium);line-height:1;white-space:nowrap;text-decoration:none;transition:background var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter),box-shadow var(--dur-fast) var(--ease-enter)}
.ef-badge:focus,.ef-badge:visited{text-decoration:none}@media (hover:hover){.ef-badge:hover{text-decoration:none}}
.ef-badge:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-badge>[data-icon]{pointer-events:none;flex:none}
.ef-badge--default{background:var(--surface-sunken);border-color:var(--border-strong);color:var(--text-primary)}
.ef-badge--secondary{background:var(--surface-sunken);color:var(--text-secondary)}
.ef-badge--outline{background:transparent;border-color:var(--border-strong);color:var(--text-primary)}
.ef-badge--ghost{background:transparent;color:var(--text-secondary)}
.ef-badge--link{height:auto;padding:0;background:transparent;color:var(--text-link)}
.ef-badge--accent{background:var(--accent-subtle);border-color:transparent;color:var(--accent-subtle-fg)}
.ef-badge--success{background:var(--status-success-bg);border-color:transparent;color:var(--status-success-text)}
.ef-badge--warning{background:var(--status-warning-bg);border-color:transparent;color:var(--status-warning-text)}
.ef-badge--danger{background:var(--status-danger-bg);border-color:transparent;color:var(--status-danger-text)}
.ef-badge--brand{background:var(--cream-50);border-color:transparent;color:var(--cocoa-700)}
.ef-badge--solid{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast)}
.ef-badge--soon{background:transparent;border-color:var(--border-strong);color:var(--text-primary);font-weight:var(--weight-semibold)}
.ef-badge--soon-accent{background:var(--accent-subtle);border-color:var(--accent-subtle-border);color:var(--accent-subtle-fg);font-weight:var(--weight-semibold)}
.ef-badge--soon-quiet{background:transparent;border-style:dashed;border-color:var(--border-strong);color:var(--text-secondary);font-weight:var(--weight-medium)}
/* The badge of a product page: 24px, semibold, padded 10px, an icon 6px from the words (design-tokens v0.17.0). */
.ef-badge[data-size="page"]{height:var(--space-6);padding:0 var(--space-2-5);gap:var(--space-1-5);font-size:var(--text-xs);font-weight:var(--weight-semibold);line-height:1}
.ef-badge--link[data-size="page"]{height:auto}
.ef-badge--soon-quiet[data-size="page"]{font-weight:var(--weight-medium)}
/* A filled page badge takes no room for an edge, as the pages draw it: its forced-colours edge is an inset outline. */
.ef-badge--secondary[data-size="page"],.ef-badge--ghost[data-size="page"],.ef-badge--accent[data-size="page"],.ef-badge--success[data-size="page"],.ef-badge--warning[data-size="page"],.ef-badge--danger[data-size="page"],.ef-badge--brand[data-size="page"]{border-width:0;outline:1px solid transparent;outline-offset:-1px}
@media (hover:hover){.ef-badge--default:hover{border-color:var(--border-hover)}}
@media (hover:hover){.ef-badge--solid:hover{background:var(--accent-hover);border-color:var(--accent-edge)}}
@media (hover:hover){.ef-badge--secondary:hover,.ef-badge--outline:hover,.ef-badge--ghost:hover{background:var(--surface-sunken)}}
@media (hover:hover){.ef-badge--default.ef-badge--accent:hover{background:var(--accent-subtle);border-color:transparent}}
@media (hover:hover){.ef-badge--default.ef-badge--success:hover{background:var(--status-success-bg);border-color:transparent}}
@media (hover:hover){.ef-badge--default.ef-badge--warning:hover{background:var(--status-warning-bg);border-color:transparent}}
@media (hover:hover){.ef-badge--default.ef-badge--brand:hover{background:var(--cream-50);border-color:transparent}}
@media (hover:hover){.ef-badge--link:hover{color:var(--text-link-hover);text-decoration:none}}
[data-theme="dark"] .ef-badge--brand{background:var(--accent-subtle);color:var(--accent-subtle-fg)}
@media (prefers-color-scheme:dark){:root:not(:where([data-theme="light"])) .ef-badge--brand{background:var(--accent-subtle);color:var(--accent-subtle-fg)}}
`;

export function badgeVariants({ variant = 'default', className = '' } = {}) {
  return `ef-badge ef-badge--${variant}${className ? ' ' + className : ''}`;
}
const SAYS_SOON = ['soon', 'soon-accent', 'soon-quiet'];

// One form per language on every product page; another language falls back to the English words, marked as English.
const SOON = { en: 'Coming soon', id: 'Segera hadir' };
function soonWords(lang) {
  const code = String(lang || 'en')
    .split('-')[0]
    .toLowerCase();
  if (SOON[code]) return SOON[code];
  return lang ? <span lang="en">{SOON.en}</span> : SOON.en;
}

export const Badge = React.forwardRef(function Badge(
  { variant = 'default', size = 'default', asChild = false, children, className, ...props },
  ref,
) {
  injectEfCss('ef-css-badge', CSS);
  const classes = badgeVariants({ variant, className });
  const sized = size === 'page' ? { 'data-size': 'page' } : null;

  if (asChild) {
    const child = React.Children.only(children);
    return React.cloneElement(child, {
      ...props,
      ...child.props,
      ...sized,
      ref: mergeRefs(ref, child.ref),
      'data-slot': 'badge',
      className: `${classes}${child.props.className ? ' ' + child.props.className : ''}`,
    });
  }

  return (
    <span {...props} {...sized} ref={ref} data-slot="badge" className={classes}>
      {children ?? (SAYS_SOON.includes(variant) ? soonWords(props.lang) : null)}
    </span>
  );
});
