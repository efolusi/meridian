'use client';
import React from 'react';
import { injectEfCss, cssPct, styleRef, labelsFor, pluralLabel } from '../runtime/runtime.jsx';
const CSS = `
.ef-bars-chart{position:relative}
.ef-bars{display:flex;align-items:flex-end;gap:var(--space-1);width:100%}
.ef-bars__bar{flex:1;min-width:3px;border-radius:var(--radius-xs) var(--radius-xs) 0 0;background:var(--border-control);transition:background var(--dur-fast) var(--ease-enter)}
.ef-bars__bar--hi{background:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-edge)}
/* The highlight is carried by its outline, not by tone alone (WCAG 1.4.1): the base bars have none. Forced colours drop the shadow. */
@media (forced-colors:active){.ef-bars__bar--hi{outline:1px solid Highlight}}
@media (hover:hover){.ef-bars__bar:hover{background:var(--accent-subtle-fg)}}
.ef-bars__sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ef-bars__labels{display:flex;justify-content:space-between;margin-top:var(--space-2);font-family:var(--font-mono);font-size:10px;color:var(--text-muted)}
`;
// Fixed default locale: the runtime default would differ between server and browser.
const LABELS = {
  en: { 'summary.one': 'Bar chart, {count} bar, highest {name} {value}', 'summary.other': 'Bar chart, {count} bars, highest {name} {value}', empty: 'Bar chart, no data', label: 'Label', value: 'Value' },
  id: { 'summary.other': 'Diagram batang, {count} batang, tertinggi {name} {value}', empty: 'Diagram batang, tanpa data', label: 'Label', value: 'Nilai' },
};
export function BarChart({ data = [], height = 140, highlightLast = 0, categories, lang = 'en', labels, format, locale = 'en-US', 'aria-label': ariaLabel, style, className, ...rest }) {
  const text = labelsFor(LABELS, lang, labels);
  injectEfCss('ef-css-bars', CSS);
  const vals = data.map(d => typeof d === 'number' ? d : d.value);
  const max = Math.max(...vals, 1);
  const nf = new Intl.NumberFormat(locale);
  const fmt = v => format ? format(v) : nf.format(v);
  const name = i => (data[i] && data[i].label) || (categories && categories[i]) || String(i + 1);
  const top = vals.reduce((best, v, i) => v > vals[best] ? i : best, 0);
  const summary = ariaLabel || (vals.length
    ? pluralLabel(text, 'summary', vals.length, lang, { name: name(top), value: fmt(vals[top]) })
    : text.empty);
  return (
    <div {...rest} className={`ef-bars-chart${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-bars" role="img" aria-label={summary} ref={styleRef({ height })}>
        {vals.map((v, i) => (
          <div key={i} className={`ef-bars__bar${i >= vals.length - highlightLast ? ' ef-bars__bar--hi' : ''}`}
            ref={styleRef({ height: cssPct(Math.max(2, (v / max) * 100)) })}
            title={(data[i] && data[i].label ? data[i].label + ' · ' : '') + fmt(v)}></div>
        ))}
      </div>
      {vals.length ? (
        <div className="ef-bars__sr">
          <table>
            <thead><tr><th scope="col">{text.label}</th><th scope="col">{text.value}</th></tr></thead>
            <tbody>{vals.map((v, i) => <tr key={i}><th scope="row">{name(i)}</th><td>{fmt(v)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : null}
      {categories && categories.length ? <div className="ef-bars__labels" aria-hidden="true">{categories.map((l, i) => <span key={i}>{l}</span>)}</div> : null}
    </div>
  );
}
