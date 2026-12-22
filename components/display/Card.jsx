'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';

const CSS = `
.ef-card{background:var(--surface-card);border:1px solid var(--border-default);border-radius:var(--radius-md)}
.ef-card--elevated{background:var(--surface-elevated);border:1px solid transparent;box-shadow:var(--shadow-elevated)}
.ef-card--elevated :is(.ef-item[data-variant="muted"],.ef-bubble[data-variant="secondary"]>.ef-bubble__content,.ef-badge--secondary,.ef-empty__media[data-variant="icon"],.ef-attachment__media,.ef-filetile__icon){border:1px solid var(--border-default)}
.ef-card--interactive{cursor:pointer;transition:border-color var(--dur-fast) var(--ease-enter),background var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-card--interactive:hover{border-color:var(--sand-400)}}
.ef-card--interactive:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-card--interactive:active{background:var(--surface-subtle)}
.ef-card--composed{--card-spacing:16px;display:flex;flex-direction:column;gap:var(--card-spacing);overflow:hidden;padding-block:var(--card-spacing);font-size:var(--text-sm);color:var(--text-primary)}
.ef-card--composed[data-size="sm"]{--card-spacing:12px}
.ef-card--composed:has(>.ef-card__footer){padding-block-end:0}
.ef-card--composed:has(>img:first-child){padding-block-start:0}
.ef-card--composed>img:first-child{border-start-start-radius:var(--radius-md);border-start-end-radius:var(--radius-md)}
.ef-card--composed>img:last-child{border-end-start-radius:var(--radius-md);border-end-end-radius:var(--radius-md)}
/* The card of the approved product pages: 32px padding, 24px on a phone, 16px between its parts, 22px
   corners and the small shadow. A linked one lifts 2px with the medium shadow and the strong edge; it stays in place under
   reduced motion and keeps the edge and shadow change. */
.ef-card--composed[data-size="page"]{--card-spacing:var(--space-8);gap:var(--space-4);border-radius:var(--radius-lg);box-shadow:var(--shadow-sm)}
@media (max-width:767px){.ef-card--composed[data-size="page"]{--card-spacing:var(--space-6)}}
.ef-card--composed[data-size="page"]>img:first-child{border-start-start-radius:var(--radius-lg);border-start-end-radius:var(--radius-lg)}
.ef-card--composed[data-size="page"]>img:last-child{border-end-start-radius:var(--radius-lg);border-end-end-radius:var(--radius-lg)}
.ef-card--composed[data-size="page"]>.ef-card__footer{border-end-start-radius:var(--radius-lg);border-end-end-radius:var(--radius-lg)}
/* The header of a page card: an 18px display title with the description 8px under it, in 14px secondary words. */
.ef-card--composed[data-size="page"] .ef-card__header{gap:var(--space-2)}
.ef-card--composed[data-size="page"] .ef-card__title:not(.ef-card__title--display){font-family:var(--font-display);font-size:var(--text-xl);line-height:var(--leading-snug);letter-spacing:var(--tracking-tight)}
.ef-card--composed[data-size="page"] .ef-card__description{font-size:var(--text-md);line-height:var(--leading-normal);color:var(--text-secondary)}
.ef-card--interactive[data-size="page"]{transition:transform var(--dur-base) var(--ease-enter),box-shadow var(--dur-base) var(--ease-enter),border-color var(--dur-base) var(--ease-enter)}
@media (hover:hover){.ef-card--interactive[data-size="page"]:hover{transform:translateY(calc(-1 * var(--space-0-5)));box-shadow:var(--shadow-md);border-color:var(--border-strong)}}
.ef-card--interactive[data-size="page"]:focus-visible{box-shadow:var(--focus-ring)}
.ef-card--interactive[data-size="page"]:active{background:var(--surface-card)}
@media (prefers-reduced-motion:reduce){.ef-card--interactive[data-size="page"]{transition:box-shadow var(--dur-base) var(--ease-enter),border-color var(--dur-base) var(--ease-enter)}@media (hover:hover){.ef-card--interactive[data-size="page"]:hover{transform:none}}}
.ef-card__header{display:grid;grid-template-columns:minmax(0,1fr);grid-auto-rows:min-content;align-items:start;gap:var(--space-1);padding-inline:var(--card-spacing,var(--space-5))}
.ef-card__header:has(.ef-card__action){grid-template-columns:minmax(0,1fr) fit-content(60%)}
.ef-card__title{margin:0;font-family:var(--font-sans);font-size:var(--text-lg);font-weight:var(--weight-semibold);line-height:var(--leading-tight);letter-spacing:0;color:var(--text-primary)}
.ef-card__title--display{font-family:var(--font-display);font-size:var(--text-2xl);font-weight:var(--weight-bold);line-height:var(--leading-snug);letter-spacing:var(--tracking-display)}
.ef-card__description{font-size:var(--text-sm);line-height:var(--leading-relaxed);color:var(--text-muted)}
.ef-card__action{grid-column:2;grid-row:1/span 2;align-self:start;justify-self:end}
.ef-card__content{padding-inline:var(--card-spacing)}
.ef-card__footer{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2);padding:var(--card-spacing);border-top:1px solid var(--border-default);background:var(--surface-subtle);border-end-start-radius:var(--radius-md);border-end-end-radius:var(--radius-md)}
`;

function cx(base, className) {
  return base + (className ? ` ${className}` : '');
}

export const CardHeader = React.forwardRef(function CardHeader({ className, ...rest }, ref) {
  return <div {...rest} ref={ref} data-slot="card-header" className={cx('ef-card__header', className)} />;
});

export const CardTitle = React.forwardRef(function CardTitle({ as: Heading = 'h2', size = 'default', className, ...rest }, ref) {
  return <Heading {...rest} ref={ref} data-slot="card-title" className={cx(size === 'display' ? 'ef-card__title ef-card__title--display' : 'ef-card__title', className)} />;
});

export const CardDescription = React.forwardRef(function CardDescription({ className, ...rest }, ref) {
  return <div {...rest} ref={ref} data-slot="card-description" className={cx('ef-card__description', className)} />;
});

export const CardAction = React.forwardRef(function CardAction({ className, ...rest }, ref) {
  return <div {...rest} ref={ref} data-slot="card-action" data-wrap-buttons="" className={cx('ef-card__action', className)} />;
});

export const CardContent = React.forwardRef(function CardContent({ className, ...rest }, ref) {
  return <div {...rest} ref={ref} data-slot="card-content" className={cx('ef-card__content', className)} />;
});

export const CardFooter = React.forwardRef(function CardFooter({ className, ...rest }, ref) {
  return <div {...rest} ref={ref} data-slot="card-footer" data-wrap-buttons="" className={cx('ef-card__footer', className)} />;
});

export const Card = React.forwardRef(function Card({
  size = 'default',
  elevated, interactive, children, style, className, ...rest
}, ref) {
  injectEfCss('ef-css-card', CSS);
  const rootClass = `ef-card ef-card--composed${elevated ? ' ef-card--elevated' : ''}${interactive ? ' ef-card--interactive' : ''}${className ? ` ${className}` : ''}`;
  return (
    <div {...rest} ref={ref} data-slot="card" data-size={size} className={rootClass} style={style}>
      {children}
    </div>
  );
});
