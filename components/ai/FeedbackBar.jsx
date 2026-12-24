'use client';
import React from 'react';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { checkGlyph, copyGlyph, refreshCwGlyph, thumbsDownGlyph, thumbsUpGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-feedback{display:inline-flex;align-items:center;gap:var(--space-0-5)}
.ef-feedback__btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border:none;border-radius:var(--radius-sm);background:none;cursor:pointer;color:var(--text-muted);transition:color var(--dur-fast) var(--ease-enter),background var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-feedback__btn:hover{color:var(--text-primary);background:var(--surface-sunken)}}
.ef-feedback__btn:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-feedback__btn--on{color:var(--accent-subtle-fg);background:var(--accent-subtle)}
.ef-feedback__sep{width:1px;height:14px;background:var(--border-default);margin:0 var(--space-1)}
.ef-feedback__note{font-size:var(--text-xs);color:var(--text-muted);margin-inline-start:var(--space-2)}
@media (pointer:coarse){.ef-feedback__btn{min-width:var(--tap-min);min-height:var(--tap-min)}}
.ef-feedback__btn:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { good: 'Good response', bad: 'Bad response', copy: 'Copy', regenerate: 'Regenerate' },
  id: { good: 'Respons bagus', bad: 'Respons buruk', copy: 'Salin', regenerate: 'Buat ulang' },
};
export function FeedbackBar({ onFeedback, onCopy, onRetry, copyText, note, lang = 'en', labels, style, className, ...rest }) {
  injectEfCss('ef-css-feedback', CSS);
  const text = labelsFor(LABELS, lang, labels);
  const [vote, setVote] = React.useState(null);
  const [copied, setCopied] = React.useState(false);
  const cast = dir => {
    const next = vote === dir ? null : dir;
    setVote(next);
    if (onFeedback) onFeedback(next);
  };
  const copy = () => {
    if (copyText) { try { navigator.clipboard.writeText(copyText); } catch (e) {} }
    if (onCopy) onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div {...rest} className={`ef-feedback${className ? ' ' + className : ''}`} style={style}>
      <button type="button" aria-label={text.good} aria-pressed={vote === 'up'} className={`ef-feedback__btn${vote === 'up' ? ' ef-feedback__btn--on' : ''}`} onClick={() => cast('up')}><Icon name={thumbsUpGlyph} size={12} /></button>
      <button type="button" aria-label={text.bad} aria-pressed={vote === 'down'} className={`ef-feedback__btn${vote === 'down' ? ' ef-feedback__btn--on' : ''}`} onClick={() => cast('down')}><Icon name={thumbsDownGlyph} size={12} /></button>
      <span className="ef-feedback__sep"></span>
      {onCopy || copyText ? <button type="button" aria-label={text.copy} className={`ef-feedback__btn${copied ? ' ef-feedback__btn--on' : ''}`} onClick={copy}><Icon name={copied ? checkGlyph : copyGlyph} size={12} /></button> : null}
      {onRetry ? <button type="button" aria-label={text.regenerate} className="ef-feedback__btn" onClick={onRetry}><Icon name={refreshCwGlyph} size={12} /></button> : null}
      {note ? <span className="ef-feedback__note">{note}</span> : null}
    </div>
  );
}
