'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { chevronLeftGlyph, chevronRightGlyph, ellipsisGlyph } from '../runtime/glyphs.jsx';

const CSS = `
.ef-pagination{display:flex;width:100%;justify-content:center}
.ef-pagination__content{display:flex;align-items:center;gap:var(--space-1);margin:0;padding:0;list-style:none}
.ef-pagination__item{display:inline-flex}
.ef-pagination__link{display:inline-flex;align-items:center;justify-content:center;gap:var(--gap-label-icon);min-width:var(--control-h-md);height:var(--control-h-md);padding:0 var(--space-3);border:1px solid transparent;border-radius:var(--radius-sm);background:none;cursor:pointer;font-family:var(--font-sans);font-size:var(--text-sm);color:var(--text-secondary);text-decoration:none;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-pagination__link:hover{background:var(--surface-sunken);color:var(--text-primary);text-decoration:none}}
.ef-pagination__link[aria-current="page"]{border-color:var(--border-strong);background:var(--surface-card);color:var(--text-primary);font-weight:var(--weight-semibold)}
.ef-pagination__link[aria-disabled="true"]{opacity:.4;pointer-events:none}
.ef-pagination__link:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-pagination__previous svg,.ef-pagination__next svg{transition:transform var(--dur-fast) var(--ease-enter)}
[dir="rtl"] .ef-pagination__previous svg,[dir="rtl"] .ef-pagination__next svg{transform:scaleX(-1)}
.ef-pagination__sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.ef-pagination__ellipsis{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;color:var(--text-muted)}
/* coarse pointers get the 44px touch target, like form controls do through --control-h-* */
@media (pointer:coarse){.ef-pagination__link{min-width:var(--tap-min);height:var(--tap-min)}}
.ef-pagination__link:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;

const LABELS = {
  en: { label: 'Pagination', previous: 'Previous', next: 'Next', previousPage: 'Go to previous page', nextPage: 'Go to next page', more: 'More pages' },
  id: { label: 'Navigasi halaman', previous: 'Sebelumnya', next: 'Berikutnya', previousPage: 'Ke halaman sebelumnya', nextPage: 'Ke halaman berikutnya', more: 'Halaman lainnya' },
};
const PaginationCtx = React.createContext(LABELS.en);
export const Pagination = React.forwardRef(function Pagination({ lang = 'en', labels, className, ...props }, ref) {
  injectEfCss('ef-css-pagination', CSS);
  const words = React.useMemo(() => labelsFor(LABELS, lang, labels), [lang, labels]);
  return <PaginationCtx.Provider value={words}><nav {...props} ref={ref} aria-label={props['aria-label'] || words.label} data-slot="pagination" className={`ef-pagination${className ? ' ' + className : ''}`} /></PaginationCtx.Provider>;
});

export const PaginationContent = React.forwardRef(function PaginationContent({ className, ...props }, ref) {
  injectEfCss('ef-css-pagination', CSS);
  return <ul {...props} ref={ref} data-slot="pagination-content" className={`ef-pagination__content${className ? ' ' + className : ''}`} />;
});
export const PaginationItem = React.forwardRef(function PaginationItem({ className, ...props }, ref) {
  return <li {...props} ref={ref} data-slot="pagination-item" className={`ef-pagination__item${className ? ' ' + className : ''}`} />;
});
export const PaginationLink = React.forwardRef(function PaginationLink({ isActive, size = 'icon', className, ...props }, ref) {
  return <a {...props} ref={ref} data-slot="pagination-link" data-size={size} aria-current={isActive ? 'page' : props['aria-current']} className={`ef-pagination__link${className ? ' ' + className : ''}`} />;
});
export const PaginationPrevious = React.forwardRef(function PaginationPrevious({ text, className, ...props }, ref) {
  const words = React.useContext(PaginationCtx);
  return <PaginationLink {...props} ref={ref} size="default" aria-label={props['aria-label'] || words.previousPage} className={`ef-pagination__previous${className ? ' ' + className : ''}`}><Icon name={chevronLeftGlyph} size={16} /><span>{text ?? words.previous}</span></PaginationLink>;
});
export const PaginationNext = React.forwardRef(function PaginationNext({ text, className, ...props }, ref) {
  const words = React.useContext(PaginationCtx);
  return <PaginationLink {...props} ref={ref} size="default" aria-label={props['aria-label'] || words.nextPage} className={`ef-pagination__next${className ? ' ' + className : ''}`}><span>{text ?? words.next}</span><Icon name={chevronRightGlyph} size={16} /></PaginationLink>;
});
export const PaginationEllipsis = React.forwardRef(function PaginationEllipsis({ className, ...props }, ref) {
  const words = React.useContext(PaginationCtx);
  return <span {...props} ref={ref} aria-hidden="true" data-slot="pagination-ellipsis" className={`ef-pagination__ellipsis${className ? ' ' + className : ''}`}><Icon name={ellipsisGlyph} size={16} /><span className="ef-pagination__sr">{words.more}</span></span>;
});
