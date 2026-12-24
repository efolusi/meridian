'use client';
import React from 'react';
import { injectEfCss, prefersReducedMotion, mergeRefs, styleRef, usePresence, labelsFor } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { chevronDownGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-conversation{position:relative;overflow:hidden;display:flex;flex-direction:column}
.ef-conversation__viewport{overflow-y:auto;overscroll-behavior:contain;flex:1;min-height:0}
.ef-conversation__viewport:focus-visible{outline:2px solid var(--focus-ring-color);outline-offset:-2px}
.ef-conversation__inner{display:flex;flex-direction:column;gap:var(--space-5)}
.ef-conversation__jump{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;display:inline-flex;align-items:center;gap:var(--space-2);height:30px;padding:0 var(--space-3);border-radius:var(--radius-full);border:1px solid var(--border-strong);background:var(--surface-card);box-shadow:var(--shadow-md);cursor:pointer;font-family:var(--font-sans);font-size:var(--text-sm);font-weight:500;color:var(--text-secondary);z-index:5;animation:ef-conversation-in var(--dur-fast) var(--ease-enter);transition:color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-conversation__jump:hover{color:var(--text-primary)}}
.ef-conversation__jump:focus-visible{outline:none;box-shadow:var(--focus-ring)}
@keyframes ef-conversation-in{from{opacity:0;transform:translateX(-50%) translateY(4px)}}
@keyframes ef-conversation-out{to{opacity:0;transform:translateX(-50%) translateY(4px)}}
.ef-conversation__jump[data-state="closed"]{animation:ef-reduce-fade-out var(--dur-fast) var(--ease-exit) forwards;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.ef-conversation__jump[data-state="closed"]{animation:ef-conversation-out var(--dur-fast) var(--ease-exit) forwards}}
@media (pointer:coarse){.ef-conversation__jump{min-height:var(--tap-min)}}
@media (prefers-reduced-motion:reduce){.ef-conversation__jump{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}}
.ef-conversation__jump:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { jump: 'Jump to latest', label: 'Conversation' },
  id: { jump: 'Ke pesan terbaru', label: 'Percakapan' },
};
export const Conversation = React.forwardRef(function Conversation({ height = 420, autoStick = true, jumpLabel, padding = 4, label, lang = 'en', 'aria-label': ariaLabel, 'aria-labelledby': labelledBy, children, style, className, ...rest }, ref) {
  injectEfCss('ef-css-conversation', CSS);
  const text = labelsFor(LABELS, lang, { jump: jumpLabel, label });
  const viewport = React.useRef(null);
  const inner = React.useRef(null);
  const wasBottom = React.useRef(true);
  const [atBottom, setAtBottom] = React.useState(true);
  const recompute = () => {
    const v = viewport.current;
    if (!v) return;
    const at = v.scrollHeight - v.scrollTop - v.clientHeight < 24;
    wasBottom.current = at;
    setAtBottom(at);
  };
  const toBottom = behavior => {
    const v = viewport.current;
    if (v) v.scrollTo({ top: v.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : (behavior || 'smooth') });
  };
  React.useEffect(() => {
    const v = viewport.current;
    if (v) v.scrollTop = v.scrollHeight;
    recompute();
    if (!inner.current || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (autoStick && wasBottom.current && viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight;
      recompute();
    });
    ro.observe(inner.current);
    return () => ro.disconnect();
  }, [autoStick]);
  const jumpRef = React.useRef(null);
  const { present: jumpPresent, state: jumpState } = usePresence(!atBottom, jumpRef);
  return (
    <div ref={mergeRefs(ref, styleRef({ height }))} {...rest} className={`ef-conversation${className ? ' ' + className : ''}`} style={style}>
      <div ref={mergeRefs(viewport, styleRef({ padding }))} className="ef-conversation__viewport" role={ariaLabel || labelledBy ? 'region' : 'group'} aria-label={labelledBy ? undefined : (ariaLabel || text.label)} aria-labelledby={labelledBy} tabIndex={0} onScroll={recompute}>
        <div ref={inner} className="ef-conversation__inner">{children}</div>
      </div>
      {jumpPresent ? (
        <button type="button" ref={jumpRef} data-state={jumpState} className="ef-conversation__jump" onClick={() => toBottom()}>
          <Icon name={chevronDownGlyph} size={12} />
          {text.jump}
        </button>
      ) : null}
    </div>
  );
});
