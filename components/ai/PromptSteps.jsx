'use client';
import React from 'react';
import { injectEfCss, labelsFor, fillLabel } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { useDirection } from '../display/Direction.jsx';
import { chevronLeftGlyph, chevronRightGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-promptsteps__opt--other{cursor:text}.ef-promptsteps__text{flex:1}
.ef-promptsteps{border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);padding:var(--space-1);font-family:var(--font-sans)}
.ef-promptsteps:focus-visible{outline:2px solid var(--focus-ring-color);outline-offset:2px;box-shadow:var(--focus-ring)}
.ef-promptsteps__q{padding:var(--space-2) var(--space-3) var(--space-2);font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-promptsteps__opt{display:flex;align-items:center;gap:var(--space-3);width:100%;padding:var(--space-2) var(--space-3);border:none;background:none;cursor:pointer;text-align:start;border-radius:var(--radius-sm);font-family:var(--font-sans);font-size:var(--text-md);color:var(--text-secondary);transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-promptsteps__opt--hi{background:var(--surface-sunken);color:var(--text-primary)}
.ef-promptsteps__num{flex:none;width:14px;font-variant-numeric:tabular-nums;color:var(--text-muted);font-size:var(--text-sm)}
.ef-promptsteps__other{flex:1;min-width:0;border:none;background:none;outline:none;font-family:var(--font-sans);font-size:var(--text-md);color:var(--text-primary);padding:0}
.ef-promptsteps__other::placeholder{color:var(--text-muted)}
.ef-promptsteps__opt--other:has(.ef-promptsteps__other:focus-visible){box-shadow:inset 0 0 0 2px var(--focus-ring-color)}
.ef-promptsteps__foot{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-2) var(--space-3) var(--space-1);font-size:var(--text-xs);color:var(--text-muted)}
.ef-promptsteps__back{display:inline-flex;align-items:center;gap:var(--space-1);border:none;background:none;cursor:pointer;padding:var(--space-0-5) var(--space-2);margin-inline-start:calc(-1 * var(--space-2));border-radius:var(--radius-sm);font-family:var(--font-sans);font-size:var(--text-xs);color:var(--text-muted);transition:color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-promptsteps__back:hover{color:var(--text-primary)}}
.ef-promptsteps__kbd{margin-inline-start:auto;display:inline-flex;align-items:center;gap:var(--space-1)}
.ef-promptsteps__kbd kbd{padding:1px var(--space-2);border:1px solid var(--border-default);border-radius:var(--radius-sm);background:var(--surface-subtle);font-family:var(--font-sans);font-size:var(--text-2xs);color:var(--text-secondary)}
.ef-promptsteps__opt:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-promptsteps__back:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { other: 'Type your answer', back: 'Back', step: '{step} of {total}', keys: 'select {arrows} or {digits} · confirm {enter}' },
  id: { other: 'Ketik jawaban Anda', back: 'Kembali', step: '{step} dari {total}', keys: 'pilih {arrows} atau {digits} · konfirmasi {enter}' },
};
const KEYS = { arrows: '↑↓', digits: '1–9', enter: '↵' };
/** The key hint, with each `{key}` placeholder drawn as a <kbd>. */
function keyHint(text) {
  return text.split(/\{(\w+)\}/).map((part, i) => (i % 2 ? <kbd key={i}>{KEYS[part] ?? part}</kbd> : part));
}
export function PromptSteps({ steps = [], defaultValues = {}, onAnswer, onComplete, onDismiss, lang = 'en', labels, style, className, ...rest }) {
  injectEfCss('ef-css-promptsteps', CSS);
  const text = labelsFor(LABELS, lang, labels);
  const direction = useDirection();
  const [idx, setIdx] = React.useState(0);
  const [hi, setHi] = React.useState(0);
  const [other, setOther] = React.useState('');
  const [answers, setAnswers] = React.useState(defaultValues);
  const rootRef = React.useRef(null);
  const otherRef = React.useRef(null);
  const step = steps[idx];
  const opts = step ? step.options.concat(step.other ? ['__other__'] : []) : [];
  const otherIdx = step && step.other ? opts.length - 1 : -1;
  React.useEffect(() => {
    if (hi === otherIdx && otherRef.current) otherRef.current.focus();
    else if (rootRef.current && (!document.activeElement || !rootRef.current.contains(document.activeElement) || document.activeElement === otherRef.current)) rootRef.current.focus();
  }, [hi, idx, otherIdx]);
  const reset = () => { setIdx(0); setHi(0); setOther(''); setAnswers(defaultValues); };
  const submit = () => {
    if (!step) return;
    const isOther = hi === otherIdx;
    const value = isOther ? other.trim() : opts[hi];
    if (!value) return;
    const next = { ...answers, [step.name]: value };
    setAnswers(next);
    if (onAnswer) onAnswer(value, { name: step.name, stepIndex: idx, totalSteps: steps.length });
    if (idx === steps.length - 1) { if (onComplete) onComplete(next); reset(); }
    else { setIdx(idx + 1); setHi(0); setOther(''); }
  };
  const back = () => { if (idx > 0) { setIdx(idx - 1); setHi(0); setOther(''); } };
  const onKey = e => {
    const inOther = e.target === otherRef.current;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(Math.min(opts.length - 1, hi + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(Math.max(0, hi - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'Escape') { e.preventDefault(); reset(); if (onDismiss) onDismiss(); }
    else if ((e.key === (direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft') && !inOther) || (e.key === 'Tab' && e.shiftKey)) { e.preventDefault(); back(); }
    else if (!inOther && /^[1-9]$/.test(e.key)) { const n = +e.key - 1; if (n < opts.length) { e.preventDefault(); setHi(n); } }
  };
  if (!step) return null;
  return (
    <div {...rest} ref={rootRef} tabIndex={-1} className={`ef-promptsteps${className ? ' ' + className : ''}`} style={style} onKeyDown={onKey}>
      <div className="ef-promptsteps__q">{step.question}</div>
      {opts.map((o, i) => i === otherIdx ? (
        <div key="__other" className={`ef-promptsteps__opt${hi === i ? ' ef-promptsteps__opt--hi' : ''} ef-promptsteps__opt--other`} onMouseEnter={() => setHi(i)} onClick={() => { setHi(i); if (otherRef.current) otherRef.current.focus(); }}>
          <span className="ef-promptsteps__num">{i + 1}.</span>
          <input ref={otherRef} className="ef-promptsteps__other" type="text" value={other} placeholder={typeof step.other === 'string' ? step.other : text.other} onChange={e => { setOther(e.target.value); setHi(i); }} onFocus={() => setHi(i)} />
        </div>
      ) : (
        <button key={o} type="button" className={`ef-promptsteps__opt${hi === i ? ' ef-promptsteps__opt--hi' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => { setHi(i); submit(); }}>
          <span className="ef-promptsteps__num">{i + 1}.</span>
          <span className="ef-promptsteps__text">{o}</span>
        </button>
      ))}
      <div className="ef-promptsteps__foot">
        {idx > 0 ? <button type="button" className="ef-promptsteps__back" onClick={back}><Icon name={direction === 'rtl' ? chevronRightGlyph : chevronLeftGlyph} size={12} />{text.back}</button> : null}
        <span>{fillLabel(text.step, { step: idx + 1, total: steps.length })}</span>
        <span className="ef-promptsteps__kbd">{keyHint(text.keys)}</span>
      </div>
    </div>
  );
}
