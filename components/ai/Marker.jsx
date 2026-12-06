'use client';
import React from 'react';
import { injectEfCss, mergeRefs } from '../runtime/runtime.jsx';

const CSS = `
.ef-marker{display:inline-flex;align-items:center;gap:var(--space-2);min-width:0;color:var(--text-muted);font-family:var(--font-sans);font-size:var(--text-sm);line-height:1.4}
.ef-marker--border{display:flex;width:100%;padding-block:var(--space-3);border-bottom:1px solid var(--border-default)}
.ef-marker--separator{display:flex;width:100%;gap:var(--space-3);text-align:center;white-space:nowrap}
.ef-marker--separator::before,.ef-marker--separator::after{content:"";height:1px;min-width:12px;flex:1;background:var(--border-default)}
.ef-marker__icon{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;color:var(--text-muted)}
.ef-marker__content{min-width:0;overflow-wrap:anywhere}
.ef-marker:is(a,button){border:0;background:transparent;color:var(--text-link);cursor:pointer;text-decoration:none;transition:color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-marker:is(a,button):hover{text-decoration:none;color:var(--text-link-hover)}}
.ef-marker:is(a,button):focus-visible{outline:none;box-shadow:var(--focus-ring)}
/* pressed (MD-M1): one step deeper than hover, never on a disabled control */
.ef-marker:is(a,button):active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){color:var(--text-link-hover)}
`;

function joinClasses(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function markerVariants({ variant = 'default', className } = {}) {
  return joinClasses('ef-marker', `ef-marker--${variant}`, className);
}

function renderRoot(render, props, ref) {
  if (typeof render === 'function') return render({ ...props, ref });
  if (React.isValidElement(render)) {
    return React.cloneElement(render, {
      ...render.props,
      ...props,
      className: joinClasses(props.className, render.props.className),
      ref: mergeRefs(ref, render.ref),
    });
  }
  return <div {...props} ref={ref} />;
}

export const Marker = React.forwardRef(function Marker(
  { variant = 'default', render, className, children, ...props },
  ref,
) {
  injectEfCss('ef-css-marker', CSS);
  const rootProps = {
    ...props,
    'data-variant': variant,
    className: markerVariants({ variant, className }),
    children,
  };
  return renderRoot(render, rootProps, ref);
});

export const MarkerIcon = React.forwardRef(function MarkerIcon(
  { className, ...props },
  ref,
) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={joinClasses('ef-marker__icon', className)}
      ref={ref}
    />
  );
});

export const MarkerContent = React.forwardRef(function MarkerContent(
  { className, ...props },
  ref,
) {
  return <span {...props} className={joinClasses('ef-marker__content', className)} ref={ref} />;
});
