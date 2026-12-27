'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, mergeRefs } from '../runtime/runtime.jsx';
import { chevronDownGlyph } from '../runtime/glyphs.jsx';

const CSS = `
.ef-native-select{position:relative;display:flex;align-items:center;width:100%}
.ef-native-select select{width:100%;height:var(--control-h-md);appearance:none;padding-block:0;padding-inline:calc(var(--space-3) - 1px) calc(var(--space-3) + var(--icon-md) + var(--space-2));border:1px solid var(--border-control,var(--border-strong));border-radius:var(--field-radius,var(--radius-sm));background:var(--surface-sunken);color:var(--text-primary);font:inherit;font-size:var(--text-sm);cursor:pointer}
.ef-native-select select:focus-visible{outline:none;border-color:var(--focus-ring-color);box-shadow:var(--focus-ring-field)}
.ef-native-select select:disabled{cursor:not-allowed;opacity:.5}
.ef-native-select[data-size="sm"] select{height:var(--control-h-sm)}
.ef-native-select[data-size="lg"] select{height:var(--control-h-lg)}
.ef-native-select[data-size="xl"] select{height:var(--control-h-xl);font-size:var(--text-lg)}
.ef-native-select__icon{position:absolute;inset-inline-end:var(--space-3);display:inline-flex;color:var(--text-muted);pointer-events:none}
`;
export const NativeSelect = React.forwardRef(function NativeSelect({ size = 'md', className, style, ...props }, ref) {
  injectEfCss('ef-css-native-select', CSS);
  return <span data-slot="native-select" data-size={size} className={`ef-native-select${className ? ` ${className}` : ''}`} style={style}><select {...props} ref={ref} /><span className="ef-native-select__icon"><Icon name={chevronDownGlyph} size={16} /></span></span>;
});
export const NativeSelectOption = React.forwardRef(function NativeSelectOption(props, ref) { return <option {...props} ref={ref} />; });
export const NativeSelectOptGroup = React.forwardRef(function NativeSelectOptGroup(props, ref) { return <optgroup {...props} ref={ref} />; });
