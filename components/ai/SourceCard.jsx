'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
const CSS = `
.ef-sourcecard{display:flex;flex-direction:column;overflow-wrap:break-word;gap:var(--space-2);padding:var(--space-3);border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);text-decoration:none;color:inherit;transition:border-color var(--dur-fast) var(--ease-enter),background var(--dur-fast) var(--ease-enter)}
a.ef-sourcecard{cursor:pointer;transition:border-color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){a.ef-sourcecard:hover{border-color:var(--border-strong);background:var(--surface-subtle)}}
a.ef-sourcecard:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-sourcecard--plain{border-color:transparent;background:transparent;padding:var(--space-2) var(--space-3)}
.ef-sourcecard__thumb{width:100%;aspect-ratio:16/9;border-radius:var(--radius-sm);object-fit:cover;background:var(--surface-sunken);margin-bottom:var(--space-1)}
.ef-sourcecard__domain{display:inline-flex;align-items:center;gap:var(--space-2);font-size:var(--text-xs);color:var(--text-muted)}
.ef-sourcecard__host{min-width:0}
.ef-sourcecard__domain img{width:14px;height:14px;border-radius:var(--radius-full)}
.ef-sourcecard__title{font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-primary);line-height:1.4}
.ef-sourcecard__desc{font-size:var(--text-sm);color:var(--text-muted);line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
/* pressed (MD-M1): one step deeper than hover, never on a disabled control */
a.ef-sourcecard:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
// Model-supplied URL: only http(s), mailto and relative pass (see Citation.jsx).
function safeUrl(url) {
  if (url == null || url === '') return undefined;
  const s = String(url);
  const scheme = /^\s*([a-z][a-z0-9+.-]*):/i.exec(s.replace(/[\u0000-\u001F\u007F]/g, ''));
  return !scheme || /^(https?|mailto)$/i.test(scheme[1]) ? s : undefined;
}
export function SourceCard({ href, title, description, domain, favicon, icon = 'globe', thumbnail, variant = 'card', onClick, style, className, ...rest }) {
  injectEfCss('ef-css-sourcecard', CSS);
  const link = safeUrl(href);
  const Tag = link || onClick ? 'a' : 'div';
  return (
    <Tag {...rest} className={`ef-sourcecard${variant === 'plain' ? ' ef-sourcecard--plain' : ''}${className ? ' ' + className : ''}`} style={style}
      href={link} target={link ? '_blank' : undefined} rel={link ? 'noreferrer noopener' : undefined} onClick={onClick}>
      {thumbnail ? <img className="ef-sourcecard__thumb" src={thumbnail} alt="" /> : null}
      {domain ? (
        <span className="ef-sourcecard__domain">
          {favicon ? <img src={favicon} alt="" /> : <Icon name={icon} size={12} />}
          <span className="ef-sourcecard__host">{domain}</span>
        </span>
      ) : null}
      <span className="ef-sourcecard__title">{title}</span>
      {description ? <span className="ef-sourcecard__desc">{description}</span> : null}
    </Tag>
  );
}
