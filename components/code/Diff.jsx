'use client';
import React from 'react';
import { injectEfCss, styleRef, labelsFor, pluralLabel } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { chevronRightGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-diff__name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ef-diff{border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);overflow:hidden;font-family:var(--font-mono);font-size:var(--text-sm);line-height:1.7}
.ef-diff__head{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-2) var(--space-3);background:var(--surface-subtle);border-bottom:1px solid var(--border-default);font-size:var(--text-xs);color:var(--text-secondary);font-family:var(--font-sans)}
.ef-diff__counts{margin-inline-start:auto;display:inline-flex;gap:var(--space-2);font-size:var(--text-xs);font-family:var(--font-mono);font-variant-numeric:tabular-nums}
.ef-diff__plus{color:var(--status-success-text)}
.ef-diff__minus{color:var(--status-danger-text)}
.ef-diff__scroll{overflow:auto}
.ef-diff__scroll:focus-visible{outline:2px solid var(--focus-ring-color);outline-offset:-2px}
.ef-diff__line{display:flex;white-space:pre}
.ef-diff__no{flex:none;width:38px;padding:0 var(--space-2);text-align:end;color:var(--text-muted);font-size:var(--text-2xs);user-select:none;background:var(--surface-subtle);border-inline-end:1px solid var(--border-default)}
.ef-diff__sign{flex:none;width:20px;text-align:center;user-select:none;color:var(--text-muted)}
.ef-diff__text{flex:1;padding-inline-end:var(--space-4);color:var(--text-secondary)}
.ef-diff__line--add{background:var(--status-success-bg)}
.ef-diff__line--add .ef-diff__sign,.ef-diff__line--add .ef-diff__text{color:var(--status-success-text)}
.ef-diff__line--del{background:var(--status-danger-bg)}
.ef-diff__line--del .ef-diff__sign,.ef-diff__line--del .ef-diff__text{color:var(--status-danger-text)}
.ef-diff__word--add{background:var(--status-success-border);color:var(--text-primary);border-radius:var(--radius-xs)}
.ef-diff__word--del{background:var(--status-danger-border);color:var(--text-primary);border-radius:var(--radius-xs)}
.ef-diff__skip{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-0-5) 0;color:var(--text-muted);font-size:var(--text-2xs);user-select:none}
.ef-diff__skipno{flex:none;width:76px;text-align:center;background:var(--surface-subtle);border-inline-end:1px solid var(--border-default)}
.ef-diff__file{border-top:1px solid var(--border-default)}
.ef-diff__file:first-child{border-top:none}
.ef-diff__filehead{display:flex;align-items:center;gap:var(--space-2);width:100%;padding:var(--space-2) var(--space-3);border:none;background:var(--surface-subtle);cursor:pointer;text-align:start;font-family:var(--font-mono);font-size:var(--text-xs);color:var(--text-primary);transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-diff__filehead:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-diff__filechev{display:inline-flex;color:var(--text-muted);transition:transform var(--dur-fast) var(--ease-enter)}
.ef-diff__filechev--open{transform:rotate(90deg)}
.ef-diff__filehead:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:color-mix(in srgb,currentColor 14%,transparent)}
`;
function lcsOps(a, b) {
  const m = a.length, n = b.length;
  if (m * n > 400000) {
    const ops = [];
    a.forEach(v => ops.push(['del', v]));
    b.forEach(v => ops.push(['add', v]));
    return ops;
  }
  const w = n + 1, dp = new Uint16Array((m + 1) * w);
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--)
    dp[i * w + j] = a[i] === b[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
  const ops = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { ops.push(['ctx', a[i]]); i++; j++; }
    else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) { ops.push(['del', a[i]]); i++; }
    else { ops.push(['add', b[j]]); j++; }
  }
  while (i < m) { ops.push(['del', a[i]]); i++; }
  while (j < n) { ops.push(['add', b[j]]); j++; }
  return ops;
}
function wordSegs(del, add) {
  const ta = del.split(/(\s+)/).filter(s => s !== ''), tb = add.split(/(\s+)/).filter(s => s !== '');
  const ops = lcsOps(ta, tb), d = [], a = [];
  for (const [t, v] of ops) {
    if (t === 'ctx') { d.push({ v }); a.push({ v }); }
    else if (t === 'del') d.push({ v, m: 1 });
    else a.push({ v, m: 1 });
  }
  return { d, a };
}
function splitLines(s) {
  const arr = String(s).split('\n');
  if (arr[arr.length - 1] === '') arr.pop();
  return arr;
}
export function computeDiff(from, to, { wordLevel = true, contextLines = 3 } = {}) {
  const ops = lcsOps(splitLines(from), splitLines(to));
  const rows = [];
  let oldNo = 0, newNo = 0, adds = 0, dels = 0;
  for (let i = 0; i < ops.length; i++) {
    const [t, text] = ops[i];
    if (t === 'ctx') { oldNo++; newNo++; rows.push({ type: 'ctx', text, oldNo, newNo }); continue; }
    if (t === 'del') {
      const delRun = [];
      while (i < ops.length && ops[i][0] === 'del') { delRun.push(ops[i][1]); i++; }
      const addRun = [];
      while (i < ops.length && ops[i][0] === 'add') { addRun.push(ops[i][1]); i++; }
      i--;
      const max = Math.max(delRun.length, addRun.length);
      for (let k = 0; k < max; k++) {
        const dl = delRun[k], al = addRun[k];
        const pair = wordLevel && dl !== undefined && al !== undefined ? wordSegs(dl, al) : null;
        if (dl !== undefined) { oldNo++; dels++; rows.push({ type: 'del', text: dl, oldNo, segs: pair && pair.d }); }
        if (al !== undefined) { newNo++; adds++; rows.push({ type: 'add', text: al, newNo, segs: pair && pair.a }); }
      }
      continue;
    }
    newNo++; adds++; rows.push({ type: 'add', text, newNo });
  }
  if (contextLines != null) {
    const out = [];
    let run = [];
    const flush = (leading, trailing) => {
      const keepStart = leading ? 0 : contextLines;
      const keepEnd = trailing ? 0 : contextLines;
      const skip = run.length - keepStart - keepEnd;
      if (skip > (leading || trailing ? 0 : 1)) {
        for (let k = 0; k < keepStart; k++) out.push(run[k]);
        out.push({ type: 'skip', count: skip });
        for (let k = run.length - keepEnd; k < run.length; k++) out.push(run[k]);
      } else run.forEach(r => out.push(r));
      run = [];
    };
    let seenChange = false;
    rows.forEach((r, idx) => {
      if (r.type === 'ctx') { run.push(r); if (idx === rows.length - 1) flush(!seenChange, true); }
      else { if (run.length) flush(!seenChange, false); seenChange = true; out.push(r); }
    });
    if (run.length) flush(!seenChange, true);
    return { rows: out, adds, dels };
  }
  return { rows, adds, dels };
}
const LABELS = {
  en: { label: 'Diff', 'unchanged.one': '{count} unchanged line', 'unchanged.other': '{count} unchanged lines' },
  id: { label: 'Diff', 'unchanged.other': '{count} baris tidak berubah' },
};
function Rows({ rows, text, lang }) {
  return rows.map((l, i) => {
    if (l.type === 'skip') return (
      <div key={i} className="ef-diff__skip"><span className="ef-diff__skipno">⋯</span><span>{pluralLabel(text, 'unchanged', l.count, lang)}</span></div>
    );
    const t = l.type || 'ctx';
    return (
      <div key={i} className={`ef-diff__line${t !== 'ctx' ? ' ef-diff__line--' + t : ''}`}>
        <span className="ef-diff__no">{t === 'add' ? '' : l.oldNo}</span>
        <span className="ef-diff__no">{t === 'del' ? '' : l.newNo}</span>
        <span className="ef-diff__sign">{t === 'add' ? '+' : t === 'del' ? '−' : ''}</span>
        <span className="ef-diff__text">{l.segs ? l.segs.map((s, k) => s.m ? <span key={k} className={`ef-diff__word--${t}`}>{s.v}</span> : s.v) : l.text}</span>
      </div>
    );
  });
}
function Counts({ adds, dels }) {
  return <span className="ef-diff__counts"><span className="ef-diff__plus">+{adds}</span><span className="ef-diff__minus">−{dels}</span></span>;
}
function DiffFile({ file, wordLevel, contextLines, text, lang }) {
  const [open, setOpen] = React.useState(file.defaultOpen !== false);
  const r = React.useMemo(() => computeDiff(file.from || '', file.to || '', { wordLevel, contextLines }), [file, wordLevel, contextLines]);
  return (
    <div className="ef-diff__file">
      <button type="button" className="ef-diff__filehead" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={`ef-diff__filechev${open ? ' ef-diff__filechev--open' : ''}`}><Icon name={chevronRightGlyph} size={12} /></span>
        <span className="ef-diff__name">{file.name}</span>
        <Counts adds={r.adds} dels={r.dels} />
      </button>
      {open ? <div className="ef-diff__scroll" role="group" aria-label={file.name} tabIndex={0}><Rows rows={r.rows} text={text} lang={lang} /></div> : null}
    </div>
  );
}
export function Diff({ title, from, to, files, wordLevel = true, contextLines = 3, maxHeight, label, lang = 'en', labels, 'aria-label': ariaLabel, 'aria-labelledby': labelledBy, style, className, ...rest }) {
  injectEfCss('ef-css-diff', CSS);
  const text = labelsFor(LABELS, lang, { ...labels, label });
  const single = React.useMemo(() => {
    if (files) return null;
    return computeDiff(from || '', to || '', { wordLevel, contextLines: from !== undefined ? contextLines : null });
  }, [from, to, files, wordLevel, contextLines]);
  return (
    <div {...rest} className={`ef-diff${className ? ' ' + className : ''}`} style={style}>
      {title && single ? (
        <div className="ef-diff__head">{title}<Counts adds={single.adds} dels={single.dels} /></div>
      ) : null}
      {files ? files.map((f, i) => <DiffFile key={f.name || i} file={f} wordLevel={wordLevel} contextLines={contextLines} text={text} lang={lang} />) : (
        <div className="ef-diff__scroll" role={ariaLabel || labelledBy ? 'region' : 'group'} aria-label={labelledBy ? undefined : (ariaLabel || (typeof title === 'string' && title) || text.label)} aria-labelledby={labelledBy} tabIndex={0} ref={styleRef({ 'max-height': maxHeight || undefined })}><Rows rows={single.rows} text={text} lang={lang} /></div>
      )}
    </div>
  );
}
