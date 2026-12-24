'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { useFieldProps } from './Field.jsx';
import { chevronDownGlyph, chevronUpGlyph, circleAlertGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-field{display:flex;flex-direction:column;gap:var(--space-2)}
.ef-field__label{font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-field__hint{font-size:var(--text-xs);color:var(--text-muted)}
.ef-field__error{font-size:var(--text-xs);color:var(--status-danger-text);display:flex;align-items:center;gap:var(--space-1)}
.ef-number{display:flex;align-items:stretch;overflow:hidden;border:1px solid var(--border-control,var(--border-strong));border-radius:var(--field-radius,var(--radius-sm));background:var(--surface-sunken);transition:border-color var(--dur-fast) var(--ease-enter),box-shadow var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-number:hover:not(.ef-number--disabled){border-color:var(--border-control-hover)}}
.ef-number:focus-within{border-color:var(--accent-edge);box-shadow:var(--focus-ring)}
.ef-number.ef-number--invalid{border-color:var(--status-danger-solid)}
.ef-number.ef-number--invalid:focus-within{box-shadow:var(--focus-ring-danger)}
.ef-number--disabled{background:var(--surface-subtle)}
.ef-number__el{flex:1;min-width:0;border:none;background:transparent;color:var(--text-primary);font-family:var(--font-sans);font-variant-numeric:tabular-nums}
.ef-number__el:focus{outline:none}
.ef-number__el::placeholder{color:var(--text-muted)}
.ef-number__el:disabled{color:var(--text-muted);cursor:not-allowed}
.ef-number--sm .ef-number__el{height:calc(var(--control-h-sm) - 2px);padding:0 var(--space-3);font-size:var(--text-sm)}
.ef-number--md .ef-number__el{height:calc(var(--control-h-md) - 2px);padding:0 var(--space-3);font-size:var(--text-md)}
.ef-number--lg .ef-number__el{height:calc(var(--control-h-lg) - 2px);padding:0 var(--space-4);font-size:var(--text-lg)}
.ef-number--xl .ef-number__el{height:calc(var(--control-h-xl) - 2px);padding:0 var(--space-4);font-size:var(--text-lg)}
.ef-number__steps{display:flex;flex-direction:column;flex:none;align-self:stretch;border-inline-start:1px solid var(--border-default)}
.ef-number__step{flex:1 1 0;display:flex;align-items:center;justify-content:center;width:24px;padding:0;border:none;background:transparent;color:var(--text-muted);cursor:pointer;transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-number__step:hover:not(:disabled){background:var(--surface-sunken);color:var(--text-primary)}}
.ef-number__step:disabled{opacity:.45;cursor:not-allowed}
.ef-number__step:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-number__step+.ef-number__step{border-top:1px solid var(--border-default)}
.ef-number--sm .ef-number__step{width:22px}
.ef-number--lg .ef-number__step{width:28px}
.ef-number--xl .ef-number__step{width:28px}
/* Touch: fixed-size targets grow to --tap-min; small glyph buttons keep their look and get a centred --tap-min hit area instead. */
@media (pointer:coarse){.ef-number__steps{flex-direction:row}.ef-number .ef-number__step{width:var(--tap-min)}.ef-number__step+.ef-number__step{border-top:0;border-inline-start:1px solid var(--border-default)}}
.ef-number__step:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
// How many decimal places a number carries, so a commit can round away float
// noise: 0.1 + 0.2 must land as 0.3, not 0.30000000000000004.
function decimalsOf(n) {
  if (!Number.isFinite(n)) return 0;
  const s = String(n);
  const e = s.search(/e-/i);
  const i = s.indexOf('.');
  if (e !== -1) return (+s.slice(e + 2) || 0) + (i !== -1 ? e - i - 1 : 0);
  return i === -1 ? 0 : s.length - i - 1;
}
const defaultParse = t => {
  const n = Number(t.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};
// A locale's own format and parse, derived from Intl so the two always agree:
// 'en' groups with ',' and points with '.', 'id' the other way round. Parsing
// reads the locale's real separators (via formatToParts) rather than assuming,
// so a value the field displayed round-trips back to the same number.
function localeNumber(locale) {
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 20 });
  const parts = nf.formatToParts(12345.6);
  const group = (parts.find(p => p.type === 'group') || {}).value || '';
  const decimal = (parts.find(p => p.type === 'decimal') || {}).value || '.';
  return {
    format: n => nf.format(n),
    parse: t => {
      let s = t.trim();
      if (group) s = s.split(group).join('');
      if (decimal !== '.') s = s.split(decimal).join('.');
      const n = Number(s);
      return Number.isFinite(n) ? n : null;
    },
  };
}
/**
 * A numeric field with stepper buttons — a text input with inputmode="decimal"
 * rather than type=number, so typing stays free-form and the value only
 * commits (parse → clamp → snap to step) on blur. Empty commits null.
 * ArrowUp/Down step, Shift multiplies by 10, Home/End jump to finite rails.
 */
const LABELS = {
  en: { increase: 'Increase', decrease: 'Decrease' },
  id: { increase: 'Tambah', decrease: 'Kurangi' },
};
export function NumberInput({ lang = 'en', labels, label, hint, error, invalid, value, defaultValue, onChange, min, max, step = 1, size = 'md', disabled, placeholder, locale, format, parse, style, className, ...rest }) {
  const text = labelsFor(LABELS, lang, labels);
  injectEfCss('ef-css-number', CSS);
  // locale supplies a format/parse pair when neither is given explicitly; an
  // explicit format or parse always wins over it, and no locale keeps the old
  // plain behaviour, so this is additive.
  const loc = locale && !(format && parse) ? localeNumber(locale) : null;
  // Picks up id / aria wiring when nested in a Field; standalone this is a no-op.
  const field = useFieldProps({ invalid, error, id: rest.id, 'aria-describedby': rest['aria-describedby'] });
  const uid = React.useId();
  const inputId = field.id || (label ? uid + 'n' : undefined);
  const noteId = (hint || error) ? uid + 'h' : undefined;
  const describedBy = [...new Set([field.controlProps['aria-describedby'], noteId].filter(Boolean))].join(' ') || undefined;
  const bad = field.invalid;
  const locked = disabled || !!rest.readOnly;

  const [inner, setInner] = React.useState(defaultValue !== undefined ? defaultValue : null);
  const v = value !== undefined ? value : inner;
  // The text being edited; null means "not editing, show the formatted value".
  const [draft, setDraft] = React.useState(null);

  const fmt = n => (format ? format(n) : loc ? loc.format(n) : String(n));
  const parseText = t => {
    const s = t.trim();
    if (s === '') return null;
    const n = (parse || (loc && loc.parse) || defaultParse)(s);
    return n != null && Number.isFinite(n) ? n : undefined; // undefined = unparseable
  };
  const normalize = n => {
    let x = n;
    if (step > 0) {
      const base = Number.isFinite(min) ? min : 0;
      const d = Math.max(decimalsOf(step), decimalsOf(base));
      x = base + Math.round((x - base) / step) * step;
      x = Number(x.toFixed(Math.min(d, 20)));
    }
    if (Number.isFinite(min) && x < min) x = min;
    if (Number.isFinite(max) && x > max) x = max;
    return x;
  };
  const emit = (next, e) => {
    if (value === undefined) setInner(next);
    if (onChange && !Object.is(next, v)) onChange(next, e);
  };
  const commit = e => {
    if (draft == null) return;
    const n = parseText(draft);
    setDraft(null);
    if (n === undefined) return; // unparseable: revert to the last committed value
    emit(n === null ? null : normalize(n), e);
  };
  const stepBy = (dir, mult, e) => {
    const parsed = draft != null ? parseText(draft) : v;
    const cur = parsed === undefined ? v : parsed;
    let next;
    if (cur == null) next = Number.isFinite(min) ? min : Number.isFinite(max) && dir < 0 ? max : 0;
    else next = cur + dir * step * mult;
    setDraft(null);
    emit(normalize(next), e);
  };
  const keys = e => {
    rest.onKeyDown?.(e);
    if (e.defaultPrevented) return;
    // Enter commits first so an implicit form submit reads the typed number.
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { commit(e); return; }
    if (locked) return;
    if (e.key === 'ArrowUp') { e.preventDefault(); stepBy(1, e.shiftKey ? 10 : 1, e); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); stepBy(-1, e.shiftKey ? 10 : 1, e); }
    else if (e.key === 'Home' && Number.isFinite(min)) { e.preventDefault(); setDraft(null); emit(normalize(min), e); }
    else if (e.key === 'End' && Number.isFinite(max)) { e.preventDefault(); setDraft(null); emit(normalize(max), e); }
  };

  const shown = draft != null ? draft : v == null ? '' : fmt(v);
  const upStuck = locked || (v != null && Number.isFinite(max) && v >= max);
  const downStuck = locked || (v != null && Number.isFinite(min) && v <= min);

  const control = (
    <span className={`ef-number ef-number--${size}${bad ? ' ef-number--invalid' : ''}${disabled ? ' ef-number--disabled' : ''}`}>
      <input {...rest} {...field.controlProps} id={inputId} className="ef-number__el" type="text" inputMode="decimal" autoComplete="off"
        placeholder={placeholder} disabled={disabled} value={shown} aria-invalid={bad || undefined} aria-describedby={describedBy}
        onChange={e => setDraft(e.target.value)} onKeyDown={keys} onBlur={e => { commit(e); rest.onBlur?.(e); }} />
      <span className="ef-number__steps">
        <button type="button" className="ef-number__step" aria-label={text.increase} tabIndex={-1} disabled={upStuck}
          onMouseDown={e => e.preventDefault()} onClick={e => stepBy(1, 1, e)}><Icon name={chevronUpGlyph} size={size === 'lg' || size === 'xl' ? 16 : 12} /></button>
        <button type="button" className="ef-number__step" aria-label={text.decrease} tabIndex={-1} disabled={downStuck}
          onMouseDown={e => e.preventDefault()} onClick={e => stepBy(-1, 1, e)}><Icon name={chevronDownGlyph} size={size === 'lg' || size === 'xl' ? 16 : 12} /></button>
      </span>
    </span>
  );
  if (!label && !hint && !error) return React.cloneElement(control, { style, className: control.props.className + (className ? ' ' + className : '') });
  return (
    <div className={`ef-field${className ? ' ' + className : ''}`} style={style}>
      {label ? <label htmlFor={inputId} className="ef-field__label">{label}</label> : null}
      {control}
      {error ? <span id={noteId} role="alert" className="ef-field__error"><Icon name={circleAlertGlyph} size={12} />{error}</span> : hint ? <span id={noteId} className="ef-field__hint">{hint}</span> : null}
    </div>
  );
}
