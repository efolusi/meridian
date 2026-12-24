'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, mergeRefs, styleRef, usePresence, labelsFor } from '../runtime/runtime.jsx';
import { useFieldProps } from '../forms/Field.jsx';
import { Portal, useAnchoredStyle } from '../overlay/Portal.jsx';
import { checkGlyph, clockGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-field{display:flex;flex-direction:column;gap:var(--space-2)}
.ef-field__label{font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-field__hint{font-size:var(--text-xs);color:var(--text-muted)}
.ef-timepicker{position:relative;display:flex;align-items:center}
.ef-timepicker__input{width:100%;height:var(--control-h-md);padding:0 calc(var(--space-3) + var(--icon-md) + var(--space-2)) 0 var(--space-3);border:1px solid var(--border-control,var(--border-strong));border-radius:var(--field-radius,var(--radius-sm));background:var(--surface-card);font-family:var(--font-sans);font-size:var(--text-md);color:var(--text-primary);transition:border-color var(--dur-fast) var(--ease-enter),box-shadow var(--dur-fast) var(--ease-enter)}
.ef-timepicker__input::placeholder{color:var(--text-muted)}
@media (hover:hover){.ef-timepicker__input:hover:not(:disabled){border-color:var(--border-control-hover)}}
.ef-timepicker__input:focus{outline:none;border-color:var(--accent-edge);box-shadow:var(--focus-ring)}
.ef-timepicker__input:disabled{background:var(--surface-sunken);color:var(--text-muted);cursor:not-allowed}
.ef-timepicker--invalid .ef-timepicker__input{border-color:var(--status-danger-solid)}
.ef-timepicker--invalid .ef-timepicker__input:focus{box-shadow:var(--focus-ring-danger)}
.ef-timepicker__icon{position:absolute;inset-inline-end:var(--space-3);color:var(--text-muted);display:inline-flex;pointer-events:none}
.ef-timepicker__panel{max-height:240px;overflow-y:auto;background:var(--surface-card);border:1px solid var(--border-strong);border-radius:var(--radius-md);box-shadow:var(--shadow-md);padding:var(--space-1);z-index:var(--z-popover);animation:ef-tp-in var(--dur-fast) var(--ease-enter)}
@keyframes ef-tp-in{from{opacity:0;transform:translateY(-3px)}}
@keyframes ef-tp-out{to{opacity:0;transform:translateY(-3px)}}
.ef-timepicker__panel[data-state="closed"]{animation:ef-reduce-fade-out var(--dur-fast) var(--ease-exit) forwards;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.ef-timepicker__panel[data-state="closed"]{animation:ef-tp-out var(--dur-fast) var(--ease-exit) forwards}}
.ef-timepicker__opt{display:flex;align-items:center;gap:var(--space-2);width:100%;padding:var(--space-2) var(--space-3);border:none;border-radius:var(--radius-sm);background:none;cursor:pointer;text-align:start;font-family:var(--font-sans);font-size:var(--text-sm);color:var(--text-primary);transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-timepicker__opt--hi{background:var(--surface-sunken);box-shadow:inset 0 0 0 2px var(--focus-ring-color)}
.ef-timepicker__opt__check{margin-inline-start:auto;color:var(--accent-edge);display:inline-flex}
.ef-timepicker__empty{padding:var(--space-4) var(--space-3);font-size:var(--text-sm);color:var(--text-muted);text-align:center}
/* Touch: fixed-size targets grow to --tap-min; small glyph buttons keep their look and get a centred --tap-min hit area instead. */
@media (pointer:coarse){.ef-timepicker__opt{min-height:var(--tap-min)}}
@media (prefers-reduced-motion:reduce){.ef-timepicker__panel{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}}
.ef-timepicker__opt:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const toMin = t => { const p = t.split(':'); return Number(p[0]) * 60 + Number(p[1] || 0); };
const toHM = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
const label12 = t => { const p = t.split(':').map(Number); const ap = p[0] < 12 ? 'AM' : 'PM'; return (p[0] % 12 || 12) + ':' + String(p[1]).padStart(2, '0') + ' ' + ap; };
// '9:5' -> '09:05', '14' -> '14:00', '9:05 pm' -> '21:05'; null when not a time.
const parseTyped = raw => {
  const m = /^\s*(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)?\s*$/i.exec(raw);
  if (!m) return null;
  let h = Number(m[1]);
  const mm = Number(m[2] || 0);
  const ap = m[3] ? m[3].toLowerCase() : null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap === 'pm' && h !== 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
  }
  if (h > 23 || mm > 59) return null;
  return toHM(h * 60 + mm);
};
const LABELS = {
  en: { placeholder: 'Pick a time', noMatch: 'No matching time.' },
  id: { placeholder: 'Pilih waktu', noMatch: 'Tidak ada waktu yang cocok.' },
};
export function TimePicker({ lang = 'en', labels, label, hint, value, onChange, stepMinutes = 30, minTime, maxTime, format24 = true, placeholder, disabled, invalid, style, className, id, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy, ...rest }) {
  const text = labelsFor(LABELS, lang, { ...labels, placeholder });
  injectEfCss('ef-css-timepicker', CSS);
  // Picks up id / aria wiring when nested in a Field; standalone this is a no-op.
  const field = useFieldProps({ invalid, id, 'aria-describedby': ariaDescribedBy });
  const uid = React.useId();
  const inputId = field.id || (label ? `${uid}i` : undefined);
  const hintId = hint ? `${uid}h` : undefined;
  const describedBy = [...new Set([field.controlProps['aria-describedby'], hintId].filter(Boolean))].join(' ') || undefined;
  const bad = field.invalid;
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState(null); // null = not editing, input mirrors `value`
  const [hi, setHi] = React.useState(0);
  const listId = React.useId();
  const ref = React.useRef(null);
  const panelRef = React.useRef(null);
  const { present, state } = usePresence(open, panelRef);
  const { style: anchored } = useAnchoredStyle(ref, panelRef, { open: present, placement: 'bottom', align: 'start', matchWidth: true });
  const lo = toMin(minTime || '00:00');
  const end = toMin(maxTime || '23:59');
  const step = Math.max(1, stepMinutes);
  const slots = [];
  for (let t = lo; t <= end; t += step) slots.push(toHM(t));
  const fmtSlot = t => (format24 ? t : label12(t));
  const query = q ? q.trim().toLowerCase() : '';
  const shown = query ? slots.filter(s => fmtSlot(s).toLowerCase().includes(query) || s.includes(query)) : slots;
  // Keep the highlighted option visible to sighted users the same way
  // aria-activedescendant keeps it visible to screen readers.
  React.useEffect(() => {
    if (!open) return;
    const el = document.getElementById(`${listId}-opt-${hi}`);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [open, hi, listId]);
  React.useEffect(() => {
    if (!open) return;
    const away = e => {
      const inControl = ref.current && ref.current.contains(e.target);
      const inPanel = panelRef.current && panelRef.current.contains(e.target);
      if (!inControl && !inPanel) setOpen(false);
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const openList = () => {
    if (disabled) return;
    setOpen(true);
    const idx = value ? slots.indexOf(value) : -1;
    setHi(idx >= 0 ? idx : 0);
  };
  const pick = t => { if (onChange) onChange(t); setQ(null); setOpen(false); };
  // A typed valid time commits on blur even when it is not a listed slot,
  // clamped into [minTime, maxTime]; an emptied input commits null.
  const commitTyped = () => {
    if (q == null) return;
    if (q.trim() === '') { if (onChange) onChange(null); }
    else {
      const t = parseTyped(q);
      if (t) { if (onChange) onChange(toHM(Math.min(Math.max(toMin(t), lo), end))); }
    }
    setQ(null);
  };
  const onBlur = () => { commitTyped(); setOpen(false); };
  const onKey = e => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) openList(); else setHi(h => Math.min(h + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter' && open && shown[hi]) { e.preventDefault(); pick(shown[hi]); }
    else if (e.key === 'Escape') { setOpen(false); setQ(null); }
  };
  const control = (
    <div ref={ref} className={`ef-timepicker${bad ? ' ef-timepicker--invalid' : ''}`}>
      <input {...field.controlProps} id={inputId} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} aria-describedby={describedBy} className="ef-timepicker__input" role="combobox" aria-expanded={open}
        aria-controls={listId} aria-autocomplete="list" aria-invalid={bad || undefined}
        aria-activedescendant={open && shown.length ? `${listId}-opt-${hi}` : undefined}
        placeholder={text.placeholder} disabled={disabled}
        value={q != null ? q : value ? fmtSlot(value) : ''}
        onChange={e => { setQ(e.target.value); setOpen(true); setHi(0); }}
        onClick={openList} onFocus={openList} onBlur={onBlur} onKeyDown={onKey} />
      <span className="ef-timepicker__icon"><Icon name={clockGlyph} size={16} /></span>
      {present && (
        <Portal>
          {/* mousedown is swallowed so an option click never blurs the input into a stray typed-commit */}
          <div ref={mergeRefs(panelRef, styleRef(anchored))} className="ef-timepicker__panel" data-state={state} role="listbox" id={listId} onMouseDown={e => e.preventDefault()}>
            {shown.length === 0 && <div className="ef-timepicker__empty">{text.noMatch}</div>}
            {shown.map((t, i) => (
              <button key={t} type="button" role="option" id={`${listId}-opt-${i}`} tabIndex={-1} aria-selected={t === value}
                className={`ef-timepicker__opt${i === hi ? ' ef-timepicker__opt--hi' : ''}`}
                onMouseEnter={() => setHi(i)} onClick={() => pick(t)}>
                {fmtSlot(t)}
                {t === value ? <span className="ef-timepicker__opt__check"><Icon name={checkGlyph} size={16} /></span> : null}
              </button>
            ))}
          </div>
        </Portal>
      )}
    </div>
  );
  if (!label && !hint) return <div {...rest} className={className} style={style}>{control}</div>;
  return (
    <div {...rest} className={`ef-field${className ? ' ' + className : ''}`} style={style}>
      {label ? <label htmlFor={inputId} className="ef-field__label">{label}</label> : null}
      {control}
      {hint ? <span id={hintId} className="ef-field__hint">{hint}</span> : null}
    </div>
  );
}
