'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { IconButton } from '../forms/IconButton.jsx';
import { Progress } from '../feedback/Progress.jsx';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { codeGlyph, fileGlyph, fileTextGlyph, imageGlyph, musicGlyph, packageGlyph, videoGlyph, xGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-filetile{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-3) var(--space-3);border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card)}
.ef-filetile:focus-within{border-color:var(--focus-ring-color)}
.ef-filetile__icon{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:none;border-radius:var(--radius-sm);background:var(--surface-sunken);color:var(--sand-700)}
.ef-filetile__name{font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ef-filetile__body{flex:1;min-width:0}
.ef-filetile__progress{margin-top:var(--space-1);max-width:220px}
.ef-filetile__meta{font-size:var(--text-xs);color:var(--text-muted);margin-top:1px}
.ef-filetile__meta--err{color:var(--status-danger-text)}
`;
const KIND_ICON = { image: imageGlyph, video: videoGlyph, audio: musicGlyph, code: codeGlyph, archive: packageGlyph, doc: fileTextGlyph };
const EXT_KIND = { png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', svg: 'image', webp: 'image', mp4: 'video', mov: 'video', webm: 'video', mp3: 'audio', wav: 'audio', flac: 'audio', js: 'code', ts: 'code', py: 'code', json: 'code', zip: 'archive', tar: 'archive', gz: 'archive', pdf: 'doc', doc: 'doc', docx: 'doc', md: 'doc', txt: 'doc', csv: 'doc' };
const LABELS = {
  en: { remove: 'Remove' },
  id: { remove: 'Hapus' },
};
export function FileTile({ name, size, kind, status, progress, error, onRemove, actions, lang = 'en', labels, style, className, ...rest }) {
  injectEfCss('ef-css-filetile', CSS);
  const ext = (name || '').split('.').pop().toLowerCase();
  const icon = KIND_ICON[kind || EXT_KIND[ext]] || fileGlyph;
  return (
    <div {...rest} className={`ef-filetile${className ? ' ' + className : ''}`} style={style}>
      <span className="ef-filetile__icon"><Icon name={icon} size={16} /></span>
      <div className="ef-filetile__body">
        <div className="ef-filetile__name">{name}</div>
        {error ? <div className="ef-filetile__meta ef-filetile__meta--err">{error}</div>
          : progress != null ? <Progress value={progress} aria-label={typeof name === 'string' ? name : undefined} className="ef-filetile__progress" />
          : <div className="ef-filetile__meta">{[size, status].filter(Boolean).join(' · ')}</div>}
      </div>
      {actions}
      {onRemove ? <IconButton icon={xGlyph} label={labelsFor(LABELS, lang, labels).remove} size="sm" onClick={onRemove} /> : null}
    </div>
  );
}
