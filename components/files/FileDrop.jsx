'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { uploadGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-filedrop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-2);padding:var(--space-8) var(--space-6);border:1px dashed var(--border-control, var(--border-strong));border-radius:var(--radius-md);background:var(--surface-card);cursor:pointer;text-align:center;transition:border-color var(--dur-fast) var(--ease-enter),background var(--dur-fast) var(--ease-enter)}
.ef-filedrop--over{border-color:var(--accent-edge);background:var(--surface-subtle)}@media (hover:hover){.ef-filedrop:hover{border-color:var(--accent-edge);background:var(--surface-subtle)}}
.ef-filedrop:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-filedrop__icon{color:var(--text-muted)}
.ef-filedrop--over .ef-filedrop__icon{color:var(--text-primary)}@media (hover:hover){.ef-filedrop:hover .ef-filedrop__icon{color:var(--text-primary)}}
.ef-filedrop__title{font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-filedrop__action{color:var(--text-link);font-weight:var(--weight-semibold)}
.ef-filedrop__hint{font-size:var(--text-xs);color:var(--text-muted)}
.ef-filedrop:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
// The file picker enforces accept and multiple; a drop does not, so apply the
// same rules here. Matches the accept syntax: .ext, type/*, type/subtype.
function accepts(file, accept) {
  if (!accept) return true;
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();
  const tokens = accept.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length || tokens.includes('*/*') || tokens.includes('*')) return true;
  return tokens.some(t =>
    t.startsWith('.') ? name.endsWith(t) : t.endsWith('/*') ? type.startsWith(t.slice(0, -1)) : type === t);
}
const LABELS = {
  en: { drop: 'Drop files here or', browse: 'browse' },
  id: { drop: 'Letakkan file di sini atau', browse: 'pilih file' },
};
export function FileDrop({ onFiles, onReject, accept, maxSize, multiple = true, title, hint, lang = 'en', labels, style, className, ...rest }) {
  const text = labelsFor(LABELS, lang, labels);
  injectEfCss('ef-css-filedrop', CSS);
  const [over, setOver] = React.useState(false);
  const inputRef = React.useRef(null);
  // Every file ends up in onFiles or in one onReject(files, reason) call;
  // reasons are checked in order: 'type', then 'size', then 'count'.
  const handle = files => {
    if (!files) return;
    const all = [...files];
    const wrongType = all.filter(f => !accepts(f, accept));
    const typed = all.filter(f => accepts(f, accept));
    const tooBig = maxSize != null ? typed.filter(f => f.size > maxSize) : [];
    const sized = typed.filter(f => !tooBig.includes(f));
    const ok = multiple ? sized : sized.slice(0, 1);
    const extra = sized.slice(ok.length);
    if (onReject) {
      if (wrongType.length) onReject(wrongType, 'type');
      if (tooBig.length) onReject(tooBig, 'size');
      if (extra.length) onReject(extra, 'count');
    }
    if (onFiles && ok.length) onFiles(ok);
  };
  return (
    <div {...rest} role="button" tabIndex={0} className={`ef-filedrop${over ? ' ef-filedrop--over' : ''}${className ? ' ' + className : ''}`} style={style}
      onClick={() => inputRef.current && inputRef.current.click()}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current.click(); } }}
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}>
      <span className="ef-filedrop__icon"><Icon name={uploadGlyph} size={24} /></span>
      <span className="ef-filedrop__title">{title || <span>{text.drop} <span className="ef-filedrop__action">{text.browse}</span></span>}</span>
      {hint ? <span className="ef-filedrop__hint">{hint}</span> : null}
      <input ref={inputRef} type="file" accept={accept} multiple={multiple} hidden onChange={e => { handle(e.target.files); e.target.value = ''; }} />
    </div>
  );
}
