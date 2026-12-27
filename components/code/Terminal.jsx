'use client';
import React from 'react';
import { injectEfCss, styleRef } from '../runtime/runtime.jsx';
// Static output is a named group with no live region; it takes a tab stop only while its body scrolls, so a
// keyboard can read a long line. A live terminal is a polite log, always in the tab order. Lines never wrap:
// a long one scrolls sideways.
const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;
const CSS = `
.ef-term__body{overflow-y:auto}
.ef-term{background:var(--surface-code);color:var(--code-ink);border:1px solid var(--border-code);border-radius:var(--radius-md);overflow:hidden}
.ef-term__head{display:flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-4);border-bottom:1px solid var(--code-divider)}
.ef-term__host{font-family:var(--font-mono);font-size:var(--text-2xs);color:var(--code-ink-subtle)}
.ef-term__dot{width:7px;height:7px;border-radius:var(--radius-full);background:var(--success-on-dark)}
.ef-term__body{padding:var(--space-3) var(--space-4);font-family:var(--font-mono);font-size:var(--text-sm);line-height:1.7;overflow-x:auto}
.ef-term__body:focus-visible{outline:2px solid var(--code-ink-strong);outline-offset:-2px}
.ef-term__line{white-space:pre;color:var(--code-ink)}
.ef-term__line--cmd{color:var(--cream-50)}
.ef-term__line--cmd::before{content:'$ ';color:var(--caramel-500)}
.ef-term__line--success{color:var(--success-on-dark)}
.ef-term__line--danger{color:var(--danger-on-dark)}
.ef-term__line--info{color:var(--code-ink-subtle)}
.ef-term__line--question{color:var(--code-ink-bright);font-weight:var(--weight-semibold)}
.ef-term__time{color:var(--code-ink-subtle);margin-inline-end:var(--space-3)}
@keyframes ef-term-caret{0%,100%{opacity:1}50%{opacity:0}}
.ef-term__caret{display:inline-block;width:.54em;height:1em;background:var(--cream-50);vertical-align:-.15em;animation:ef-term-caret 1s steps(1) 5}
.ef-term__line--question .ef-term__caret{margin-inline-start:.5ch}
.ef-term--quiet{background:var(--surface-sunken);color:var(--text-secondary);border-color:var(--border-default)}
.ef-term--quiet .ef-term__body:focus-visible{outline:2px solid var(--focus-ring-color)}
.ef-term--quiet .ef-term__line{color:var(--text-secondary)}
.ef-term--quiet .ef-term__line--cmd{color:var(--text-primary)}
.ef-term--quiet .ef-term__line--cmd::before{color:var(--text-muted)}
.ef-term--quiet .ef-term__line--success{color:var(--status-success-text)}
.ef-term--quiet .ef-term__line--danger{color:var(--status-danger-text)}
.ef-term--quiet .ef-term__line--info{color:var(--text-muted)}
.ef-term--quiet .ef-term__line--question{color:var(--text-primary)}
.ef-term--quiet .ef-term__time{color:var(--text-muted)}
.ef-term--quiet .ef-term__caret{background:var(--text-primary)}
.ef-term--display .ef-term__body{padding:var(--space-4);line-height:var(--leading-relaxed)}
@media (min-width:768px){.ef-term--display .ef-term__body{padding:var(--space-6);font-size:var(--text-md)}.ef-term--display .ef-term__head{padding:var(--space-3) var(--space-6)}}
`;
export function Terminal({
  host,
  lines = [],
  live,
  variant = 'default',
  size = 'default',
  maxHeight = 260,
  style,
  className,
  ...rest
}) {
  injectEfCss('ef-css-term', CSS);
  const quiet = variant === 'quiet';
  const items = lines.map((l) => (typeof l === 'string' ? { text: l } : l));
  // A question waits for an answer: on a live terminal the caret waits on its line, after the text.
  const waiting = live && items.length > 0 && items[items.length - 1].type === 'question';
  const caret = <span className="ef-term__caret" aria-hidden="true"></span>;
  const bodyRef = React.useRef(null);
  const [scrolls, setScrolls] = React.useState(false);
  useIsoLayoutEffect(() => {
    const node = bodyRef.current;
    if (!node || live) return undefined;
    const measure = () => setScrolls(node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [live, lines, maxHeight]);
  const sizeRef = React.useMemo(() => styleRef({ 'max-height': maxHeight }), [maxHeight]);
  const setBody = React.useCallback(
    (node) => {
      bodyRef.current = node;
      sizeRef(node);
    },
    [sizeRef],
  );
  const classes = `ef-term${quiet ? ' ef-term--quiet' : ''}${size === 'display' ? ' ef-term--display' : ''}${className ? ' ' + className : ''}`;
  return (
    <div {...rest} className={classes} style={style}>
      {host && !quiet ? (
        <div className="ef-term__head">
          <span className="ef-term__dot"></span>
          <span className="ef-term__host">{host}</span>
        </div>
      ) : null}
      <div
        className="ef-term__body"
        role={live ? 'log' : 'group'}
        aria-live={live ? 'polite' : undefined}
        tabIndex={live || scrolls ? 0 : undefined}
        aria-label={host || 'Terminal'}
        ref={setBody}
      >
        {items.map((item, i) => (
          <div key={i} className={`ef-term__line${item.type ? ' ef-term__line--' + item.type : ''}`}>
            {item.time ? <span className="ef-term__time">{item.time}</span> : null}
            {item.text}
            {waiting && i === items.length - 1 ? caret : null}
          </div>
        ))}
        {live && !waiting ? caret : null}
      </div>
    </div>
  );
}
