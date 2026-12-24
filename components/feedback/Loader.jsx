'use client';
import React from 'react';
import { injectEfCss, styleRef, labelsFor } from '../runtime/runtime.jsx';
const CSS = `
.ef-loader{display:inline-flex;align-items:baseline;font-family:var(--font-sans);font-size:var(--text-md);color:var(--text-muted)}
.ef-loader--pulse{animation:ef-loader-pulse var(--ef-loader-dur,1.4s) ease-in-out infinite both}
@keyframes ef-loader-pulse{0%,100%{opacity:var(--ef-pulse-floor)}50%{opacity:1}}
.ef-loader--shimmer{background:linear-gradient(90deg,color-mix(in oklab,currentColor 40%,transparent) 0%,color-mix(in oklab,currentColor 40%,transparent) 35%,currentColor 50%,color-mix(in oklab,currentColor 40%,transparent) 65%,color-mix(in oklab,currentColor 40%,transparent) 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:ef-loader-shimmer var(--ef-loader-dur,2.2s) linear infinite}
@keyframes ef-loader-shimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}
@media (prefers-reduced-motion:reduce){.ef-loader--shimmer{background:none;-webkit-text-fill-color:currentColor;animation:ef-loader-pulse var(--ef-loader-dur,var(--dur-loop-slow)) var(--ease-standard) infinite both}}
@media (forced-colors:active){.ef-loader--shimmer{background:none;-webkit-text-fill-color:currentColor}}
.ef-loader__dots{margin-inline-start:var(--space-0-5);display:inline-flex;-webkit-text-fill-color:currentColor}
.ef-loader__dots span{animation:ef-loader-dot var(--ef-loader-dur,1.4s) ease-in-out infinite both}
.ef-loader__dots span:nth-child(2){animation-delay:calc(var(--ef-loader-dur,1.4s)*.14)}
.ef-loader__dots span:nth-child(3){animation-delay:calc(var(--ef-loader-dur,1.4s)*.28)}
@keyframes ef-loader-dot{0%,80%,100%{opacity:0}40%{opacity:1}}
`;
const LABELS = {
  en: { thinking: 'Thinking', loading: 'Loading' },
  id: { thinking: 'Berpikir', loading: 'Memuat' },
};
export function Loader({ variant = 'pulse', dots, duration, lang = 'en', labels, children, style, className, ...rest }) {
  injectEfCss('ef-css-loader', CSS);
  const text = labelsFor(LABELS, lang, labels);
  const shown = children ?? text.thinking;
  return (
    <span {...rest} role="status" aria-label={typeof shown === 'string' ? shown : text.loading} className={`ef-loader ef-loader--${variant}${className ? ' ' + className : ''}`} ref={styleRef({ '--ef-loader-dur': duration ? duration + 's' : undefined })} style={style}>
      {shown}
      {dots ? <span className="ef-loader__dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span> : null}
    </span>
  );
}
