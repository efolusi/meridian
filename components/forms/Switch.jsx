'use client';
import React from 'react';
import { injectEfCss, mergeRefs } from '../runtime/runtime.jsx';
import { useFieldProps } from './Field.jsx';
const CSS = `
.ef-switch-field{display:inline-flex;align-items:center;gap:var(--space-3);cursor:pointer;user-select:none}.ef-switch{--ef-switch-shift:15px;position:relative;display:inline-flex;flex:none;width:36px;height:21px;padding:0;border:0;border-radius:var(--radius-full);background:var(--border-control,var(--border-strong));cursor:pointer;transition:background var(--dur-base) var(--ease-enter),filter var(--dur-fast) var(--ease-enter)}
.ef-switch--disabled{opacity:.45;cursor:not-allowed}
.ef-switch-field[data-disabled]{cursor:not-allowed}.ef-switch-field[data-disabled] .ef-switch__label{opacity:.45}
.ef-switch:dir(rtl){--ef-switch-shift:-15px}.ef-switch[data-state="checked"]{background:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-edge)}.ef-switch[data-state="checked"]:focus-visible{box-shadow:inset 0 0 0 1px var(--accent-edge),var(--focus-ring)}
.ef-switch__track::after{content:'';position:absolute;top:2.5px;inset-inline-start:2.5px;width:16px;height:16px;border-radius:var(--radius-full);background:var(--surface-card);box-shadow:var(--shadow-sm);transition:transform var(--dur-base) var(--ease-emphasised)}
.ef-switch[data-state="checked"] .ef-switch__track::after{transform:translateX(var(--ef-switch-shift))}.ef-switch:focus-visible{outline:none;box-shadow:var(--focus-ring)}
/* The accent edge is an inset shadow, which forced colours drop: an outline in a system colour keeps it. The focus ring is a shadow
   too, and the component sets outline:none on focus, so the forced block restates the 2px focus outline at the same
   specificity and later in the sheet; it also beats the 1px edge outline above. */
@media (forced-colors:active){.ef-switch[data-state="checked"]{outline:1px solid Highlight}}
.ef-switch--sm{--ef-switch-shift:12px;width:30px;height:18px}.ef-switch--sm:dir(rtl){--ef-switch-shift:-12px}.ef-switch--sm .ef-switch__track::after{width:13px;height:13px;top:2.5px}
.ef-switch__label{font-size:var(--text-md);color:var(--text-primary)}
/* Reduced motion: nothing moves or resizes; the end state is shown at once. */
@media (prefers-reduced-motion:reduce){.ef-switch__track::after{transition:none}}
/* pressed (MD-M1): one step deeper than hover, never on a disabled control */
.ef-switch:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){filter:brightness(.92)}
`;
export const Switch = React.forwardRef(function Switch({ label, size = 'md', disabled, checked: checkedProp, defaultChecked, onCheckedChange, onClick, name, value = 'on', required, style, className, ...rest }, ref) {
  injectEfCss('ef-css-switch', CSS);
  // Picks up id / aria wiring when nested in a Field; standalone this is a no-op.
  const field = useFieldProps({ id: rest.id, 'aria-describedby': rest['aria-describedby'] });
  const [inner, setInner] = React.useState(!!defaultChecked);
  const uid = React.useId();
  const buttonRef = React.useRef(null);
  const labelId = label ? `${uid}l` : undefined;
  const checked = checkedProp !== undefined ? checkedProp : inner;
  const control = <button ref={mergeRefs(ref, buttonRef)} type="button" role="switch" aria-checked={checked} aria-labelledby={labelId} aria-required={required || undefined} disabled={disabled} data-slot="switch" data-state={checked ? 'checked' : 'unchecked'} className={`ef-switch ef-switch--${size}${disabled ? ' ef-switch--disabled' : ''}${className ? ' ' + className : ''}`} style={style} onClick={e => { if (onClick) onClick(e); if (!e.defaultPrevented) { const next = !checked; if (checkedProp === undefined) setInner(next); if (onCheckedChange) onCheckedChange(next); } }} {...rest} {...field.controlProps}><span data-slot="switch-thumb" data-state={checked ? 'checked' : 'unchecked'} className="ef-switch__track" /></button>;
  const formValue = name && checked ? <input type="hidden" name={name} value={value} /> : null;
  if (!label) return <>{control}{formValue}</>;
  return <span className="ef-switch-field" data-disabled={disabled ? '' : undefined}>{control}<span id={labelId} className="ef-switch__label" onClick={event => { event.preventDefault(); if (!disabled) buttonRef.current?.click(); }}>{label}</span>{formValue}</span>;
});
