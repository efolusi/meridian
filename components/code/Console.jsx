'use client';
import React from 'react';
import { injectEfCss, mergeRefs, prefersReducedMotion, styleRef, labelsFor, pluralLabel } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { bugGlyph, chevronDownGlyph, chevronRightGlyph, circleAlertGlyph, infoGlyph, terminalGlyph, triangleAlertGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-console__count{margin-inline-start:auto;color:var(--text-muted)}
.ef-console{position:relative;display:flex;flex-direction:column;border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);overflow:hidden;font-family:var(--font-sans)}
.ef-console__head{display:flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);border-bottom:1px solid var(--border-default);background:var(--surface-subtle);font-size:var(--text-xs);color:var(--text-secondary)}
.ef-console__scroll{overflow-y:auto;font-family:var(--font-mono);font-size:var(--text-xs);line-height:1.6}
.ef-console__scroll:focus-visible{outline:2px solid var(--focus-ring-color);outline-offset:-2px}
.ef-console__row{display:flex;align-items:flex-start;gap:var(--space-2);padding:var(--space-2) var(--space-3);border-top:1px solid var(--border-default);color:var(--text-secondary)}
.ef-console__row:first-child{border-top:none}
.ef-console__glyph{display:inline-flex;flex:none;width:14px;margin-top:var(--space-0-5);color:var(--text-muted)}
.ef-console__row--warning .ef-console__glyph,.ef-console__row--warning .ef-console__msg{color:var(--status-warning-text)}
.ef-console__row--danger .ef-console__glyph,.ef-console__row--danger .ef-console__msg{color:var(--status-danger-text)}
.ef-console__row--debug .ef-console__glyph{color:var(--text-link)}
.ef-console__time{flex:none;color:var(--text-muted);font-variant-numeric:tabular-nums}
.ef-console__msg{flex:1;min-width:0;white-space:pre-wrap;word-break:break-word}
.ef-console__src{flex:none;margin-inline-start:auto;color:var(--text-muted);font-size:var(--text-2xs)}
.ef-console__stackbtn{display:inline-flex;align-items:center;gap:var(--space-1);border:none;background:none;padding:0;cursor:pointer;font:inherit;color:inherit;text-align:start;transition:color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-console__stackbtn:hover{color:var(--text-primary)}}
.ef-console__stackbtn:focus-visible,.ef-console__jump:focus-visible{outline:none;box-shadow:var(--focus-ring);border-radius:var(--radius-sm)}
.ef-console__jump:focus-visible{border-radius:var(--radius-full)}
.ef-console__stackchev{display:inline-flex;margin-top:var(--space-0-5);color:var(--text-muted);transition:transform var(--dur-fast) var(--ease-enter)}
.ef-console__stackchev--open{transform:rotate(90deg)}
.ef-console__stack{margin:var(--space-1) 0 0;padding-inline-start:var(--space-5);white-space:pre-wrap;color:var(--text-muted);font-size:var(--text-xs)}
.ef-console__jump{position:absolute;inset-inline-end:10px;bottom:10px;display:inline-flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);border:1px solid var(--border-strong);border-radius:var(--radius-full);background:var(--surface-card);box-shadow:var(--shadow-md);cursor:pointer;font-family:var(--font-sans);font-size:var(--text-xs);font-weight:var(--weight-semibold);color:var(--text-primary);transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-console__stackbtn:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:color-mix(in srgb,currentColor 14%,transparent)}
.ef-console__jump:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:color-mix(in srgb,currentColor 14%,transparent)}
`;
const GLYPH = { info: infoGlyph, warning: triangleAlertGlyph, danger: circleAlertGlyph, debug: bugGlyph };
function Row({ e }) {
  const [open, setOpen] = React.useState(false);
  const lvl = e.level || 'log';
  return (
    <div className={`ef-console__row${lvl !== 'log' ? ' ef-console__row--' + lvl : ''}`}>
      {e.time ? <span className="ef-console__time">{e.time}</span> : null}
      <span className="ef-console__glyph">{GLYPH[lvl] ? <Icon name={GLYPH[lvl]} size={12} /> : null}</span>
      <span className="ef-console__msg">
        {e.stack ? (
          <button type="button" className="ef-console__stackbtn" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span className={`ef-console__stackchev${open ? ' ef-console__stackchev--open' : ''}`}><Icon name={chevronRightGlyph} size={12} /></span>
            <span>{e.text}</span>
          </button>
        ) : e.text}
        {e.stack && open ? <div className="ef-console__stack">{e.stack}</div> : null}
      </span>
      {e.source ? <span className="ef-console__src">{e.source}</span> : null}
    </div>
  );
}
const LABELS = {
  en: { title: 'Console', 'entries.one': '{count} entry', 'entries.other': '{count} entries', latest: 'Latest' },
  id: { title: 'Konsol', 'entries.other': '{count} entri', latest: 'Terbaru' },
};
export function Console({ title, lang = 'en', labels, entries = [], height = 240, style, className, ...rest }) {
  injectEfCss('ef-css-console', CSS);
  const text = labelsFor(LABELS, lang, { ...labels, title });
  const viewport = React.useRef(null);
  const wasBottom = React.useRef(true);
  const [atBottom, setAtBottom] = React.useState(true);
  const recompute = () => {
    const v = viewport.current;
    if (!v) return;
    const b = v.scrollHeight - v.scrollTop - v.clientHeight < 24;
    wasBottom.current = b;
    setAtBottom(b);
  };
  React.useEffect(() => {
    const v = viewport.current;
    if (v && wasBottom.current) v.scrollTop = v.scrollHeight;
    recompute();
  }, [entries.length]);
  return (
    <div {...rest} className={`ef-console${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-console__head"><Icon name={terminalGlyph} size={12} />{text.title}<span className="ef-console__count">{pluralLabel(text, 'entries', entries.length, lang)}</span></div>
      <div ref={mergeRefs(viewport, styleRef({ height }))} className="ef-console__scroll" role="log" aria-label={title} tabIndex={0} aria-live="polite" onScroll={recompute}>
        {entries.map((e, i) => <Row key={i} e={e} />)}
      </div>
      {!atBottom ? <button type="button" className="ef-console__jump" onClick={() => { const v = viewport.current; if (v) v.scrollTo({ top: v.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); }}><Icon name={chevronDownGlyph} size={12} />{text.latest}</button> : null}
    </div>
  );
}
