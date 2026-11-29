'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';
const CSS = `
.ef-stat__label{overflow-wrap:break-word;font-size:var(--text-sm);color:var(--text-muted);font-weight:var(--weight-medium)}
.ef-stat__row{display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--space-2);margin-top:var(--space-2)}
.ef-stat__value{min-width:0;overflow-wrap:break-word;font-family:var(--font-mono);font-size:var(--text-3xl);font-weight:var(--weight-semibold);letter-spacing:-0.01em;color:var(--text-primary)}
.ef-stat__delta{font-size:var(--text-xs);font-weight:var(--weight-medium);white-space:nowrap}
.ef-stat__delta--up{color:var(--status-success-text)}
.ef-stat__delta--down{color:var(--status-danger-text)}
.ef-stat__delta--flat{color:var(--text-muted)}
.ef-stat__hint{overflow-wrap:break-word;font-size:var(--text-xs);color:var(--text-muted);margin-top:var(--space-1)}
`;
export function Stat({ label, value, delta, direction = 'flat', hint, style, className, ...rest }) {
  injectEfCss('ef-css-stat', CSS);
  const arrow = direction === 'up' ? '↑ ' : direction === 'down' ? '↓ ' : '';
  return (
    <div {...rest} className={className} style={style}>
      <div className="ef-stat__label">{label}</div>
      <div className="ef-stat__row">
        <span className="ef-stat__value">{value}</span>
        {delta != null ? <span className={`ef-stat__delta ef-stat__delta--${direction}`}>{arrow}{delta}</span> : null}
      </div>
      {hint ? <div className="ef-stat__hint">{hint}</div> : null}
    </div>
  );
}
