'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss } from '../runtime/runtime.jsx';
import { checkGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-steps{display:flex;flex-direction:column;gap:0}
.ef-steps__item{display:flex;gap:var(--space-3)}
.ef-steps__rail{display:flex;flex-direction:column;align-items:center;flex:none}
.ef-steps__marker{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:var(--radius-full);border:1.5px solid var(--sand-300);background:var(--surface-card);color:var(--text-muted);font-size:var(--text-2xs);font-weight:var(--weight-semibold);font-family:var(--font-mono);flex:none;transition:background var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter)}
.ef-steps__item--done .ef-steps__marker{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast)}
.ef-steps__item--active .ef-steps__marker{border-color:var(--accent-edge);color:var(--text-primary)}
/* A line joins its marker to the next one: it starts at one marker's edge and ends at the next, no gap, no stub. */
.ef-steps__line{width:1.5px;flex:1;min-height:16px;background:var(--sand-200)}
.ef-steps__item--done .ef-steps__line{background:var(--accent-edge)}
.ef-steps__content{padding-bottom:var(--space-5);min-width:0;max-width:100%;overflow-wrap:break-word}
.ef-steps__item:last-child .ef-steps__content{padding-bottom:0}
.ef-steps__title{font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-muted);line-height:24px}
.ef-steps__item--active .ef-steps__title,.ef-steps__item--done .ef-steps__title{color:var(--text-primary)}
.ef-steps__desc{font-size:var(--text-sm);color:var(--text-muted);margin-top:var(--space-0-5);line-height:1.5}
.ef-steps--h{flex-direction:row;gap:0;width:100%}
.ef-steps--h .ef-steps__item{flex:1;min-width:0;flex-direction:column;gap:var(--space-2)}
.ef-steps--h .ef-steps__rail{flex-direction:row;width:100%}
.ef-steps--h .ef-steps__line{width:auto;flex:1;height:1.5px;min-height:0;align-self:center}
.ef-steps--h .ef-steps__item:last-child{flex:none;width:24px;align-items:flex-end}
.ef-steps--h .ef-steps__item:last-child .ef-steps__content{width:max-content;max-width:10rem}
.ef-steps--h .ef-steps__item:last-child .ef-steps__rail{justify-content:flex-end}
.ef-steps--h .ef-steps__item:last-child .ef-steps__line{display:none}
.ef-steps--h .ef-steps__item:last-child .ef-steps__content{text-align:end}
.ef-steps--h .ef-steps__content{padding-bottom:0}
`;
export function Steps({ items, current = 0, orientation = 'vertical', style, className, ...rest }) {
  injectEfCss('ef-css-steps', CSS);
  return (
    <div {...rest} className={`ef-steps${orientation === 'horizontal' ? ' ef-steps--h' : ''}${className ? ' ' + className : ''}`} style={style}>
      {items.map((it, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'todo';
        return (
          <div key={it.id || i} className={`ef-steps__item ef-steps__item--${state}`}>
            <div className="ef-steps__rail">
              <span className="ef-steps__marker">{state === 'done' ? <Icon name={checkGlyph} size={12} strokeWidth={2.5} /> : i + 1}</span>
              {(orientation === 'horizontal' || i < items.length - 1) && <span className="ef-steps__line"></span>}
            </div>
            <div className="ef-steps__content">
              <div className="ef-steps__title">{it.title}</div>
              {it.description ? <div className="ef-steps__desc">{it.description}</div> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
