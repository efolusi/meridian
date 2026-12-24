'use client';
import React from 'react';
import { injectEfCss, isElementOfType, mergeRefs, styleRef, labelsFor } from '../runtime/runtime.jsx';
const CSS = `
.ef-scrollarea{position:relative;overflow:hidden}
.ef-scrollarea__viewport{width:100%;height:100%;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--border-strong) transparent}
.ef-scrollarea__viewport:focus-visible{outline:none;box-shadow:var(--focus-ring);border-radius:inherit}
.ef-scrollarea__viewport::-webkit-scrollbar{width:9px;height:9px}
.ef-scrollarea__viewport::-webkit-scrollbar-track{background:transparent}
.ef-scrollarea__viewport::-webkit-scrollbar-thumb{background:var(--border-strong);border-radius:var(--radius-full);border:2px solid transparent;background-clip:content-box}
@media (hover:hover){.ef-scrollarea__viewport::-webkit-scrollbar-thumb:hover{background:var(--text-muted);border:2px solid transparent;background-clip:content-box}}
.ef-scrollarea__bar{position:absolute;pointer-events:none;opacity:0}
`;
const LABELS = {
  en: { label: 'Scroll area' },
  id: { label: 'Area gulir' },
};
export const ScrollArea = React.forwardRef(function ScrollArea({ maxHeight, height, label: labelProp, lang = 'en', 'aria-label': ariaLabel, 'aria-labelledby': labelledBy, children, style, className, ...rest }, ref) {
  injectEfCss('ef-css-scrollarea', CSS);
  const label = labelProp ?? labelsFor(LABELS, lang).label;
  const nodes = React.Children.toArray(children);
  const bars = nodes.filter(child => isElementOfType(child, ScrollBar));
  const content = nodes.filter(child => !isElementOfType(child, ScrollBar));
  return <div {...rest} ref={mergeRefs(ref, styleRef({ 'max-height': maxHeight, height }))} data-slot="scroll-area" className={`ef-scrollarea${className ? ' ' + className : ''}`} style={style}><div tabIndex={0} role={ariaLabel || labelledBy ? 'region' : 'group'} aria-label={labelledBy ? undefined : (ariaLabel || label)} aria-labelledby={labelledBy} data-slot="scroll-area-viewport" className="ef-scrollarea__viewport" ref={styleRef({ 'max-height': maxHeight, height })}>{content}</div>{bars}</div>;
});
export const ScrollBar = React.forwardRef(function ScrollBar({ orientation = 'vertical', className, ...props }, ref) {
  return <span {...props} ref={ref} aria-hidden="true" data-slot="scroll-area-scrollbar" data-orientation={orientation} className={`ef-scrollarea__bar${className ? ' ' + className : ''}`} />;
});
