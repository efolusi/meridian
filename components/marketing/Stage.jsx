'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';

// The ground behind a large drawing on a marketing page (design-tokens docs/illustration.md). The drawing is
// decoration: the text beside it or the parts laid over it say what it shows, so it is hidden from assistive tech.
// The stage is the positioning box for those parts; where each one sits is the page's choice.
const CSS = `
.ef-stage{position:relative;isolation:isolate;overflow:hidden;border-radius:var(--radius-xl);background:var(--surface-stage);color:var(--text-primary)}
.ef-stage::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(55% 65% at 50% 40%,color-mix(in oklch,var(--surface-page) 55%,transparent),transparent);pointer-events:none}
.ef-stage__art{filter:drop-shadow(0 18px 28px color-mix(in srgb,var(--illustration-accent-right) 16%,transparent))}
.ef-stage__art>svg,.ef-stage__art>img{display:block;width:100%;height:auto}
@media (max-width:639px){.ef-stage{border-radius:var(--radius-lg)}}
`;

export const Stage = React.forwardRef(function Stage({ art, className, children, ...rest }, ref) {
  injectEfCss('ef-css-stage', CSS);
  return (
    <div {...rest} ref={ref} data-slot="stage" className={`ef-stage${className ? ` ${className}` : ''}`}>
      {art ? (
        <div className="ef-stage__art" aria-hidden="true">
          {art}
        </div>
      ) : null}
      {children}
    </div>
  );
});
