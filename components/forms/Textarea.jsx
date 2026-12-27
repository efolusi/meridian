'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss } from '../runtime/runtime.jsx';
import { useFieldProps } from './Field.jsx';
import { circleAlertGlyph } from '../runtime/glyphs.jsx';

const CSS = `
.ef-field{display:flex;flex-direction:column;gap:var(--space-2)}
.ef-field__label{font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-field__hint{font-size:var(--text-xs);color:var(--text-muted)}
.ef-field__error{font-size:var(--text-xs);color:var(--status-danger-text);display:flex;align-items:center;gap:var(--space-1)}
.ef-textarea{width:100%;min-height:80px;padding:var(--space-3) var(--space-3);border:1px solid var(--border-control,var(--border-strong));border-radius:var(--field-radius,var(--radius-sm));background:var(--surface-sunken);color:var(--text-primary);font-family:var(--font-sans);font-size:var(--text-md);line-height:var(--leading-normal);resize:vertical;transition:border-color var(--dur-fast) var(--ease-enter),box-shadow var(--dur-fast) var(--ease-enter)}
.ef-textarea::placeholder{color:var(--text-muted)}
@media (hover:hover){.ef-textarea:hover:not(:disabled){border-color:var(--border-control-hover)}}
.ef-textarea:focus{outline:none;border-color:var(--focus-ring-color);box-shadow:var(--focus-ring-field)}
.ef-textarea:disabled{background:var(--surface-subtle);color:var(--text-muted);cursor:not-allowed}
.ef-textarea--invalid{border-color:var(--status-danger-solid)}
.ef-textarea--invalid:focus{border-color:var(--status-danger-solid);box-shadow:var(--focus-ring-field-danger)}
`;

export const Textarea = React.forwardRef(function Textarea(
  { label, hint, error, invalid, style, className, ...rest },
  ref,
) {
  injectEfCss('ef-css-textarea', CSS);
  const uid = React.useId();
  const field = useFieldProps({ invalid, error, id: rest.id, 'aria-describedby': rest['aria-describedby'] });
  const bad = field.invalid;
  const controlId = field.id || rest.id || ((label || hint || error) ? `${uid}c` : undefined);
  const noteId = (hint || error) ? `${uid}n` : undefined;
  const describedBy = [...new Set([field.controlProps['aria-describedby'], rest['aria-describedby'], noteId].filter(Boolean))].join(' ') || undefined;
  const control = (
    <textarea
      {...rest}
      {...field.controlProps}
      ref={ref}
      id={controlId}
      data-slot="textarea"
      aria-describedby={describedBy}
      aria-invalid={bad || rest['aria-invalid'] || undefined}
      className={`ef-textarea${bad ? ' ef-textarea--invalid' : ''}${className ? ' ' + className : ''}`}
      style={style}
    />
  );

  if (!label && !hint && !error) return control;
  return (
    <div className="ef-field">
      {label ? <label className="ef-field__label" htmlFor={controlId}>{label}</label> : null}
      {control}
      {error ? <span id={noteId} role="alert" className="ef-field__error"><Icon name={circleAlertGlyph} size={12} />{error}</span> : hint ? <span id={noteId} className="ef-field__hint">{hint}</span> : null}
    </div>
  );
});
