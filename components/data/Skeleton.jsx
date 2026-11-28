'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';

const CSS = `
.ef-skel{display:block;background:var(--border-default);border-radius:var(--radius-sm)}
@media (forced-colors:active){.ef-skel{forced-color-adjust:none;background:GrayText}}
`;

export const Skeleton = React.forwardRef(function Skeleton(
  { className, ...rest },
  ref,
) {
  injectEfCss('ef-css-skel', CSS);
  return <div aria-hidden="true" {...rest} ref={ref} data-slot="skeleton" className={`ef-skel${className ? ' ' + className : ''}`} />;
});
