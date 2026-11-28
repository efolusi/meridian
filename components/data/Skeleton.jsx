'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';

const CSS = `
@keyframes ef-skel{0%,100%{opacity:1}50%{opacity:.45}}
.ef-skel{display:block;background:var(--border-default);border-radius:var(--radius-sm);animation:ef-skel var(--dur-loop) var(--ease-standard) infinite}
.ef-skel[data-shimmer]{background:linear-gradient(90deg,var(--border-default) 0%,var(--border-strong) 50%,var(--border-default) 100%) 100% 0/200% 100%;animation:ef-skel-shimmer var(--dur-loop-slow) linear infinite}
@keyframes ef-skel-shimmer{to{background-position:-100% 0}}
@keyframes ef-skel-calm{0%,100%{opacity:1}50%{opacity:.6}}
@media (prefers-reduced-motion:reduce){.ef-skel,.ef-skel[data-shimmer]{background:var(--border-default);animation:ef-skel-calm var(--dur-loop-slow) var(--ease-standard) infinite}}
@media (forced-colors:active){.ef-skel,.ef-skel[data-shimmer]{forced-color-adjust:none;background:GrayText}}
`;

export const Skeleton = React.forwardRef(function Skeleton(
  { shimmer = false, className, ...rest },
  ref,
) {
  injectEfCss('ef-css-skel', CSS);
  return <div aria-hidden="true" {...rest} ref={ref} data-slot="skeleton" data-shimmer={shimmer ? '' : undefined} className={`ef-skel${className ? ' ' + className : ''}`} />;
});
