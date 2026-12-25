'use client';
import React from 'react';
import { injectEfCss, prefersReducedMotion } from '../runtime/runtime.jsx';

// The items are listed once for assistive tech and keyboards (the list shows itself when a link in it takes focus); the
// moving track is a decorative, inert copy. The track runs once, at most 5 seconds, and comes to rest on its finished
// frame, so nothing on the page moves longer than 5 seconds and no pause button is needed (WCAG 2.2.2). It runs again
// when the pointer comes onto it, when focus leaves the list, and when it comes back into view. Two keyframes of the same
// travel swap on data-run, so a replay restarts the animation without a reflow. With reduced motion, and before the
// first run, it stands on its finished frame.
const CSS = `
.ef-marquee{position:relative;display:flex;align-items:center;border-top:1px solid var(--border-default);background:var(--surface-subtle);overflow:hidden;--ef-marquee-sign:-1}
[dir="rtl"] .ef-marquee,.ef-marquee[dir="rtl"]{--ef-marquee-sign:1}
.ef-marquee__list{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;list-style:none}
.ef-marquee__list:focus-within{position:static;display:flex;flex:1;flex-wrap:wrap;gap:var(--space-2) var(--space-5);width:auto;height:auto;margin:0;padding:var(--space-2) var(--space-6);overflow:visible;clip:auto;white-space:normal}
.ef-marquee__list:focus-within~.ef-marquee__viewport{display:none}
.ef-marquee__list a{display:inline-flex;align-items:center;min-height:var(--tap-min);color:var(--text-primary)}
.ef-marquee__list a:focus-visible{outline:none;border-radius:var(--radius-xs);box-shadow:var(--focus-ring)}
.ef-marquee__viewport{flex:1;min-width:0;overflow:hidden}
.ef-marquee__track{display:flex;width:max-content;transform:translateX(calc(var(--ef-marquee-sign) * 25%))}
.ef-marquee[data-run="a"] .ef-marquee__track{animation:ef-marquee-a var(--ef-marquee-duration,4.5s) var(--ease-exit) both}
.ef-marquee[data-run="b"] .ef-marquee__track{animation:ef-marquee-b var(--ef-marquee-duration,4.5s) var(--ease-exit) both}
.ef-marquee__item{display:inline-flex;align-items:center;padding-block:var(--space-3);font-family:var(--font-mono);font-size:var(--text-xs);font-weight:var(--weight-medium);letter-spacing:var(--tracking-wide);text-transform:uppercase;color:var(--text-muted);white-space:nowrap}
.ef-marquee__item::after{content:'';width:var(--space-1);height:var(--space-1);margin-inline:var(--space-6);border-radius:var(--radius-full);background:var(--brand-500)}
.ef-marquee__item:nth-child(4n+2)::after{background:var(--status-success-solid)}
.ef-marquee__item:nth-child(4n+3)::after{background:var(--status-warning-solid)}
.ef-marquee__item:nth-child(4n)::after{background:var(--status-danger-solid)}
@keyframes ef-marquee-a{from{transform:translateX(0)}to{transform:translateX(calc(var(--ef-marquee-sign) * 25%))}}
@keyframes ef-marquee-b{from{transform:translateX(0)}to{transform:translateX(calc(var(--ef-marquee-sign) * 25%))}}
@media (prefers-reduced-motion:reduce){.ef-marquee[data-run] .ef-marquee__track{animation:none}}
`;

/** The longest run, in seconds: past 5 seconds a moving part needs a pause control. */
export const MARQUEE_MAX_SECONDS = 5;

// The moving copies are decoration: inert keeps any link inside them out of the tab
// order from the first server-rendered paint, before hydration. React 18 renders an
// unknown attribute from a string, React 19 knows inert as a boolean.
export function inertProp(version = React.version) {
  return { inert: Number.parseInt(version, 10) >= 19 ? true : '' };
}
const INERT = inertProp();

export const Marquee = React.forwardRef(function Marquee(
  { items = [], label, duration = 4.5, className, style, onMouseEnter, onBlur, ...rest },
  ref,
) {
  injectEfCss('ef-css-marquee', CSS);
  const seconds = Math.min(MARQUEE_MAX_SECONDS, Math.max(0, Number(duration) || 0));
  const [run, setRun] = React.useState(null);
  const replay = React.useCallback(() => {
    if (!prefersReducedMotion()) setRun((r) => (r === 'a' ? 'b' : 'a'));
  }, []);
  const rootRef = React.useRef(null);
  // The duration goes through the CSSOM, not a style attribute, so strict-CSP pages keep it.
  React.useEffect(() => {
    rootRef.current?.style.setProperty('--ef-marquee-duration', `${seconds}s`);
  }, [seconds]);
  // Each time it comes into view it runs once.
  React.useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) replay();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [replay]);
  const setRef = (node) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <div
      {...rest}
      ref={setRef}
      data-slot="marquee"
      data-run={run ?? undefined}
      className={`ef-marquee${className ? ` ${className}` : ''}`}
      data-duration={seconds}
      style={style}
      onMouseEnter={(e) => {
        onMouseEnter?.(e);
        replay();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        // Focus left the list: the track shows again and runs once.
        if (!e.currentTarget.contains(e.relatedTarget)) replay();
      }}
    >
      <ul className="ef-marquee__list" aria-label={label}>
        {items.map((item, i) => <li key={i}>{item}</li>)}
      </ul>
      <div className="ef-marquee__viewport" aria-hidden="true" {...INERT}>
        <div className="ef-marquee__track">
          {[...items, ...items].map((item, i) => <span className="ef-marquee__item" key={i}>{item}</span>)}
        </div>
      </div>
    </div>
  );
});
