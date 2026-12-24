'use client';
import React from 'react';
import { injectEfCss, cssPct, prefersReducedMotion, styleRef, labelsFor } from '../runtime/runtime.jsx';
const CSS = `
.ef-usage{display:flex;flex-direction:column;gap:var(--space-2)}
.ef-usage__row{display:flex;align-items:baseline;gap:var(--space-2)}
.ef-usage__label{font-size:var(--text-sm);font-weight:600;color:var(--text-primary)}
.ef-usage__figures{margin-inline-start:auto;font-family:var(--font-mono);font-size:var(--text-xs);color:var(--text-muted)}
.ef-usage__track{height:6px;border-radius:var(--radius-full);background:var(--surface-sunken);overflow:hidden}
.ef-usage__fill{display:block;width:0;height:100%;border-radius:var(--radius-full);background:var(--accent-edge);transition:width var(--dur-progress) linear}
.ef-usage--warn .ef-usage__fill{background:var(--status-warning-solid)}
.ef-usage--over .ef-usage__fill{background:var(--status-danger-solid)}
.ef-usage__foot{display:flex;gap:var(--space-2);font-size:var(--text-xs);color:var(--text-muted)}
.ef-usage__cost{margin-inline-start:auto;font-family:var(--font-mono)}
/* Reduced motion: nothing moves or resizes; the end state is shown at once. */
@media (prefers-reduced-motion:reduce){.ef-usage__fill{transition:none}}
`;
const LABELS = {
  en: { label: 'Usage' },
  id: { label: 'Pemakaian' },
};
export function UsageMeter({ used = 0, limit = 100, label: labelProp, lang = 'en', unit = '', cost, hint, warnAt = 0.8, animated, format, locale = 'en-US', style, className, ...rest }) {
  injectEfCss('ef-css-usage', CSS);
  const label = labelProp ?? labelsFor(LABELS, lang).label;
  const [shown, setShown] = React.useState(animated ? 0 : used);
  React.useEffect(() => {
    if (!animated || prefersReducedMotion()) { setShown(used); return; }
    let raf, start = null;
    const from = shown, to = used;
    const tick = now => {
      if (start === null) start = now;
      const t = Math.min(1, (now - start) / 500);
      setShown(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [used, animated]);
  const ratio = limit > 0 ? used / limit : 0;
  // Fixed default locale: the runtime default would differ between server and browser.
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const fmt = format || (v => nf.format(Math.round(v)));
  const tone = ratio >= 1 ? ' ef-usage--over' : ratio >= warnAt ? ' ef-usage--warn' : '';
  const shownRatio = limit > 0 ? shown / limit : 0;
  return (
    <div {...rest} className={`ef-usage${tone}${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-usage__row">
        <span className="ef-usage__label">{label}</span>
        <span className="ef-usage__figures">{fmt(shown)} / {fmt(limit)}{unit ? ' ' + unit : ''}</span>
      </div>
      <div className="ef-usage__track" role="progressbar" aria-valuenow={Math.round(Math.min(1, Math.max(0, ratio)) * 100)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${fmt(used)} / ${fmt(limit)}${unit ? " " + unit : ""}`} aria-label={label}>
        <span className="ef-usage__fill" ref={styleRef({ width: cssPct(Math.min(100, (animated ? shownRatio : ratio) * 100)) })}></span>
      </div>
      {hint || cost ? (
        <div className="ef-usage__foot">
          {hint ? <span>{hint}</span> : null}
          {cost ? <span className="ef-usage__cost">{cost}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
