'use client';
import React from 'react';
import { injectEfCss, usePresence, labelsFor, fillLabel } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { chevronLeftGlyph, chevronRightGlyph, externalLinkGlyph, globeGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-citation__pop-title,.ef-citation__pop-desc{display:block}
.ef-citation__pop-nav{display:flex}
.ef-citation{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 var(--space-1);margin:0 1px;vertical-align:super;border-radius:var(--radius-xs);border:1px solid var(--accent-subtle-border);background:var(--accent-subtle);color:var(--accent-subtle-fg);font-family:var(--font-mono);font-size:10px;font-weight:600;text-decoration:none;cursor:pointer;line-height:1;transition:border-color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-citation:hover{border-color:var(--accent-subtle-fg)}}
.ef-citation:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-citation__wrap{position:relative;display:inline}
.ef-citation__pop{position:absolute;bottom:calc(100% + 8px);inset-inline-start:0;width:280px;background:var(--surface-card);border:1px solid var(--border-strong);border-radius:var(--radius-md);box-shadow:var(--shadow-md);padding:var(--space-3);z-index:var(--z-popover);animation:ef-citation-in var(--dur-fast) var(--ease-enter);cursor:default;text-align:start}
@keyframes ef-citation-in{from{opacity:0;transform:translateY(3px)}}
@keyframes ef-citation-out{to{opacity:0;transform:translateY(3px)}}
.ef-citation__pop[data-state="closed"]{animation:ef-reduce-fade-out var(--dur-fast) var(--ease-exit) forwards;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.ef-citation__pop[data-state="closed"]{animation:ef-citation-out var(--dur-fast) var(--ease-exit) forwards}}
.ef-citation__pop-name{display:flex;align-items:center;gap:var(--space-2);font-family:var(--font-mono);font-size:var(--text-2xs);color:var(--text-muted)}
.ef-citation__pop-title{font-size:var(--text-md);font-weight:600;color:var(--text-primary);line-height:1.4;margin-top:var(--space-1)}
.ef-citation__pop-desc{font-size:var(--text-sm);line-height:1.55;color:var(--text-secondary);margin-top:var(--space-1);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.ef-citation__pop-nav{display:flex;align-items:center;gap:var(--space-1);margin-top:var(--space-2);padding-top:var(--space-2);border-top:1px solid var(--border-default)}
.ef-citation__pop-btn{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid var(--border-default);border-radius:var(--radius-sm);background:none;cursor:pointer;color:var(--text-secondary);transition:color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-citation__pop-btn:hover{color:var(--text-primary);background:var(--surface-subtle)}}
.ef-citation__pop-count{margin-inline-start:auto;font-family:var(--font-mono);font-size:var(--text-2xs);color:var(--text-muted)}
.ef-sources{display:flex;flex-direction:column;border:1px solid var(--border-default);border-radius:var(--radius-md);overflow:hidden}
.ef-sources__head{padding:var(--space-2) var(--space-3);font-size:var(--text-2xs);font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted);background:var(--surface-subtle);border-bottom:1px solid var(--border-default)}
.ef-sources__item{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-2) var(--space-3);text-decoration:none;border-bottom:1px solid var(--border-default);transition:background var(--dur-fast) var(--ease-enter)}
.ef-sources__item:last-child{border-bottom:none}
@media (hover:hover){.ef-sources__item:hover{background:var(--surface-subtle)}}
.ef-sources__item:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-sources__num{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:var(--radius-xs);background:var(--accent-subtle);color:var(--accent-subtle-fg);font-family:var(--font-mono);font-size:10.5px;font-weight:600}
.ef-sources__title{flex:1;min-width:0;font-size:var(--text-md);font-weight:500;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ef-sources__domain{flex:none;font-family:var(--font-mono);font-size:var(--text-xs);color:var(--text-muted)}
.ef-sources__ext{flex:none;display:inline-flex;color:var(--text-muted)}
@media (pointer:coarse){.ef-citation__pop-btn{min-width:var(--tap-min);min-height:var(--tap-min)}}
@media (prefers-reduced-motion:reduce){.ef-citation__pop{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}}
.ef-citation:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-citation__pop-btn:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
// Source and preview URLs usually come from model or tool output, so a
// javascript:, vbscript: or data: URL must never reach an href or iframe src.
// Relative, fragment, http(s) and mailto URLs pass through unchanged.
function safeUrl(url) {
  if (url == null || url === '') return undefined;
  const s = String(url);
  const scheme = /^\s*([a-z][a-z0-9+.-]*):/i.exec(s.replace(/[\u0000-\u001F\u007F]/g, ''));
  return !scheme || /^(https?|mailto)$/i.test(scheme[1]) ? s : undefined;
}
const LABELS = {
  en: { source: 'Source {index}', sourceTitled: 'Source {index}: {title}', domain: 'source', previous: 'Previous source', next: 'Next source', sources: 'Sources' },
  id: { source: 'Sumber {index}', sourceTitled: 'Sumber {index}: {title}', domain: 'sumber', previous: 'Sumber sebelumnya', next: 'Sumber berikutnya', sources: 'Sumber' },
};
export function Citation({ index, href, title, sources, onClick, lang = 'en', labels, style, className, ...rest }) {
  injectEfCss('ef-css-citation', CSS);
  const text = labelsFor(LABELS, lang, labels);
  const [open, setOpen] = React.useState(false);
  const [i, setI] = React.useState(0);
  const t = React.useRef(null);
  const popRef = React.useRef(null);
  const { present, state } = usePresence(open, popRef);
  const list = sources && sources.length ? sources : null;
  const link = safeUrl(href);
  const enter = () => { if (!list) return; clearTimeout(t.current); t.current = setTimeout(() => setOpen(true), 200); };
  const leave = () => { clearTimeout(t.current); t.current = setTimeout(() => setOpen(false), 180); };
  React.useEffect(() => () => clearTimeout(t.current), []);
  const chip = (
    <a href={link || (list && list[0] && safeUrl(list[0].url)) || '#'} title={title} onClick={onClick} target={link ? '_blank' : undefined} rel={link ? 'noopener' : undefined}
      className={`ef-citation${className ? ' ' + className : ''}`} {...(list ? {} : { style })} aria-label={fillLabel(title ? text.sourceTitled : text.source, { index, title })}>{index}</a>
  );
  if (!list) return chip;
  const cur = list[Math.abs(i) % list.length];
  return (
    <span {...rest} className="ef-citation__wrap" style={style} onMouseEnter={enter} onMouseLeave={leave}
      onFocus={enter} onBlur={leave}
      onKeyDown={e => { if (e.key === 'Escape' && open) { e.stopPropagation(); clearTimeout(t.current); setOpen(false); } }}>
      {chip}
      {present ? (
        <span ref={popRef} className="ef-citation__pop" role="dialog" data-state={state}>
          <span className="ef-citation__pop-name"><Icon name={globeGlyph} size={12} />{cur.domain || text.domain}</span>
          <span className="ef-citation__pop-title">{cur.title}</span>
          {cur.description ? <span className="ef-citation__pop-desc">{cur.description}</span> : null}
          {list.length > 1 ? (
            <span className="ef-citation__pop-nav">
              <button type="button" aria-label={text.previous} className="ef-citation__pop-btn" onClick={() => setI((i - 1 + list.length) % list.length)}><Icon name={chevronLeftGlyph} size={12} /></button>
              <button type="button" aria-label={text.next} className="ef-citation__pop-btn" onClick={() => setI((i + 1) % list.length)}><Icon name={chevronRightGlyph} size={12} /></button>
              <span className="ef-citation__pop-count">{(Math.abs(i) % list.length) + 1}/{list.length}</span>
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
export function SourceList({ sources = [], title, lang = 'en', style, className, ...rest }) {
  injectEfCss('ef-css-citation', CSS);
  const heading = title ?? labelsFor(LABELS, lang).sources;
  return (
    <div {...rest} className={`ef-sources${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-sources__head">{heading}</div>
      {sources.map((s, i) => {
        const url = safeUrl(s.url);
        return (
        <a key={s.index || i} className="ef-sources__item" href={url || '#'} target={url ? '_blank' : undefined} rel={url ? 'noopener' : undefined}>
          <span className="ef-sources__num">{s.index || i + 1}</span>
          <span className="ef-sources__title">{s.title}</span>
          {s.domain ? <span className="ef-sources__domain">{s.domain}</span> : null}
          <span className="ef-sources__ext"><Icon name={externalLinkGlyph} size={12} /></span>
        </a>
        );
      })}
    </div>
  );
}
