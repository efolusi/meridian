'use client';
import React from 'react';
import { injectEfCss, labelsFor, fillLabel } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { checkGlyph, copyGlyph, eyeGlyph, eyeOffGlyph, keyGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-env{border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);font-family:var(--font-sans)}
.ef-env__head{display:flex;align-items:center;gap:var(--space-2);padding:var(--space-3) var(--space-4)}
.ef-env__glyph{display:inline-flex;color:var(--text-muted)}
.ef-env__title{flex:1;min-width:0;font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-env__btn{display:inline-flex;align-items:center;justify-content:center;width:var(--control-h-sm);height:var(--control-h-sm);border:none;background:none;cursor:pointer;color:var(--text-muted);border-radius:var(--radius-sm);transition:color var(--dur-fast) var(--ease-enter),background var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-env__btn:hover{color:var(--text-primary);background:var(--surface-subtle)}}
.ef-env__btn:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-env__btn--done{color:var(--status-success-text)}
.ef-env__list{padding:0 var(--space-2) var(--space-2)}
.ef-env__row{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-1) var(--space-2);border-radius:var(--radius-sm)}
@media (hover:hover){.ef-env__row:hover{background:var(--surface-subtle)}}
.ef-env__name{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:var(--font-mono);font-size:var(--text-sm);color:var(--text-muted)}
.ef-env__val{flex:1;min-width:4ch;margin-inline-start:auto;text-align:end;font-family:var(--font-mono);font-size:var(--text-sm);color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ef-env__row .ef-env__btn{width:var(--control-h-xs);height:var(--control-h-xs)}
/* Revealed by a pointer that can hover; shown at rest where nothing hovers, so a touch user can copy and reveal a value. */
@media (hover:hover){.ef-env__row .ef-env__btn{opacity:0}.ef-env__row:hover .ef-env__btn,.ef-env__row:focus-within .ef-env__btn{opacity:1}}
@media (hover:none),(pointer:coarse){.ef-env__row .ef-env__btn{opacity:1}}
.ef-env__row .ef-env__btn--done{opacity:1}
@media (pointer:coarse){.ef-env__btn{min-width:var(--tap-min);min-height:var(--tap-min)}}
.ef-env__btn:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:color-mix(in srgb,currentColor 14%,transparent)}
`;
const MASK = '••••••••';
const LABELS = {
  en: { title: 'Environment', copy: 'Copy {name}', reveal: 'Reveal secrets', hide: 'Hide secrets' },
  id: { title: 'Lingkungan', copy: 'Salin {name}', reveal: 'Tampilkan rahasia', hide: 'Sembunyikan rahasia' },
};
function Row({ v, visible, text }) {
  const [copied, setCopied] = React.useState(false);
  const masked = v.secret && !visible;
  const copy = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(v.value).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 1200);
  };
  return (
    <div className="ef-env__row">
      <span className="ef-env__name" title={v.name}>{v.name}</span>
      <span className="ef-env__val" title={masked ? undefined : v.value}>{masked ? MASK : v.value}</span>
      <button type="button" className={`ef-env__btn${copied ? ' ef-env__btn--done' : ''}`} aria-label={fillLabel(text.copy, { name: v.name })} onClick={copy}><Icon name={copied ? checkGlyph : copyGlyph} size={12} /></button>
    </div>
  );
}
export function EnvList({ title, lang = 'en', labels, vars = [], defaultOpen = false, style, className, ...rest }) {
  injectEfCss('ef-css-env', CSS);
  const text = labelsFor(LABELS, lang, { ...labels, title });
  const [visible, setVisible] = React.useState(!!defaultOpen);
  const hasSecrets = vars.some(v => v.secret);
  return (
    <div {...rest} className={`ef-env${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-env__head">
        <span className="ef-env__glyph"><Icon name={keyGlyph} size={16} /></span>
        <span className="ef-env__title">{text.title}</span>
        {hasSecrets ? <button type="button" className="ef-env__btn" aria-label={visible ? text.hide : text.reveal} aria-pressed={visible} onClick={() => setVisible(!visible)}><Icon name={visible ? eyeOffGlyph : eyeGlyph} size={16} /></button> : null}
      </div>
      <div className="ef-env__list">
        {vars.map((v, i) => <Row key={i} v={v} visible={visible} text={text} />)}
      </div>
    </div>
  );
}
