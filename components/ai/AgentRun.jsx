'use client';
import React from 'react';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { checkGlyph, chevronDownGlyph, loaderCircleGlyph, xGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-agentrun{display:flex;flex-direction:column}
.ef-agentrun__step{display:flex;gap:var(--space-3);position:relative}
.ef-agentrun__rail{display:flex;flex-direction:column;align-items:center;flex:none;width:22px}
.ef-agentrun__dot{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:var(--radius-full);border:1px solid var(--border-strong);background:var(--surface-card);color:var(--text-muted);flex:none}
.ef-agentrun__step--done .ef-agentrun__dot{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast)}
.ef-agentrun__step--active .ef-agentrun__dot{border-color:var(--accent-edge);color:var(--accent-edge)}
.ef-agentrun__step--error .ef-agentrun__dot{background:var(--status-danger-bg);border-color:var(--status-danger-solid);color:var(--status-danger-text)}
.ef-agentrun__pip{display:inline-block;width:5px;height:5px;border-radius:var(--radius-full);background:currentColor}
.ef-agentrun__spin{display:inline-flex;animation:ef-agentrun-spin var(--dur-spin) linear infinite}
@keyframes ef-agentrun-spin{to{transform:rotate(360deg)}}
.ef-agentrun__line{width:1px;flex:1;background:var(--border-default);margin:var(--space-1) 0}
.ef-agentrun__step--done .ef-agentrun__line{background:var(--accent-subtle-border)}
.ef-agentrun__content{flex:1;min-width:0;padding:1px 0 var(--space-5)}
.ef-agentrun__step:last-child .ef-agentrun__content{padding-bottom:var(--space-0-5)}
.ef-agentrun__title{display:flex;align-items:baseline;gap:var(--space-2);font-size:var(--text-sm);font-weight:600;color:var(--text-primary)}
.ef-agentrun__step--pending .ef-agentrun__title{color:var(--text-muted);font-weight:500}
.ef-agentrun__time{margin-inline-start:auto;font-family:var(--font-mono);font-size:var(--text-2xs);color:var(--text-muted);flex:none}
.ef-agentrun__detail{font-size:var(--text-sm);line-height:1.55;color:var(--text-secondary);margin-top:var(--space-1)}
.ef-agentrun__toggle{display:inline-flex;align-items:center;gap:var(--gap-label-icon);border:none;background:none;padding:0;cursor:pointer;font-family:var(--font-sans);font-size:var(--text-xs);font-weight:500;color:var(--text-muted);margin-top:var(--space-1);transition:color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-agentrun__toggle:hover{color:var(--text-primary)}}
.ef-agentrun__toggle:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-agentrun__toggle .ef-agentrun__tchev{display:inline-flex;transition:transform var(--dur-base) var(--ease-enter)}
.ef-agentrun__toggle--open .ef-agentrun__tchev{transform:rotate(180deg)}
.ef-agentrun__panel{margin-top:var(--space-2);display:flex;flex-direction:column;gap:var(--space-2)}
.ef-agentrun__toggle:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { showDetail: 'Show detail', hideDetail: 'Hide detail' },
  id: { showDetail: 'Tampilkan detail', hideDetail: 'Sembunyikan detail' },
};
export function AgentRun({ steps = [], lang = 'en', labels, style, className, ...rest }) {
  injectEfCss('ef-css-agentrun', CSS);
  const text = labelsFor(LABELS, lang, labels);
  const [openIds, setOpenIds] = React.useState(() => new Set(steps.filter(s => s.defaultOpen).map((s, idx) => s.id || idx)));
  const flip = key => setOpenIds(prev => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  return (
    <div {...rest} className={`ef-agentrun${className ? ' ' + className : ''}`} style={style} role="list">
      {steps.map((s, i) => {
        const st = s.status || 'pending';
        return (
          <div key={s.id || i} role="listitem" className={`ef-agentrun__step ef-agentrun__step--${st}`}>
            <div className="ef-agentrun__rail">
              <span className="ef-agentrun__dot">
                {st === 'done' ? <Icon name={checkGlyph} size={12} />
                  : st === 'active' ? <span className="ef-agentrun__spin"><Icon name={loaderCircleGlyph} size={12} /></span>
                  : st === 'error' ? <Icon name={xGlyph} size={12} />
                  : <span className="ef-agentrun__pip"></span>}
              </span>
              {i < steps.length - 1 ? <span className="ef-agentrun__line"></span> : null}
            </div>
            <div className="ef-agentrun__content">
              <div className="ef-agentrun__title">{s.title}{s.time ? <span className="ef-agentrun__time">{s.time}</span> : null}</div>
              {s.detail ? <div className="ef-agentrun__detail">{s.detail}</div> : null}
              {s.children ? (
                <React.Fragment>
                  <button type="button" className={`ef-agentrun__toggle${openIds.has(s.id || i) ? ' ef-agentrun__toggle--open' : ''}`} aria-expanded={openIds.has(s.id || i)} onClick={() => flip(s.id || i)}>
                    {openIds.has(s.id || i) ? text.hideDetail : text.showDetail}
                    <span className="ef-agentrun__tchev"><Icon name={chevronDownGlyph} size={12} /></span>
                  </button>
                  {openIds.has(s.id || i) ? <div className="ef-agentrun__panel">{s.children}</div> : null}
                </React.Fragment>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
