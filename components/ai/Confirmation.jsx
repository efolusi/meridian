'use client';
import React from 'react';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { circleAlertGlyph, circleCheckGlyph, shieldCheckGlyph, triangleAlertGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-confirm{border-radius:var(--radius-md);background:var(--surface-card);border:1px solid var(--accent-subtle-border);box-shadow:0 0 0 2px var(--accent-subtle)}
.ef-confirm--danger{border-color:var(--danger-300,var(--danger-600));box-shadow:0 0 0 2px var(--status-danger-bg)}
.ef-confirm--settled{border-color:var(--border-default);box-shadow:none}
.ef-confirm__head{display:flex;align-items:center;gap:var(--space-2);padding:var(--space-3) var(--space-4) 0}
.ef-confirm__icon{display:inline-flex;color:var(--accent-subtle-fg);flex:none}
.ef-confirm--danger .ef-confirm__icon{color:var(--status-danger-text)}
.ef-confirm__title{font-size:var(--text-sm);font-weight:600;color:var(--text-primary)}
.ef-confirm__desc{padding:var(--space-2) var(--space-4) 0;font-size:var(--text-md);line-height:1.6;color:var(--text-secondary)}
.ef-confirm__content{padding:var(--space-3) var(--space-4) 0}
.ef-confirm__actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--space-2);padding:var(--space-3) var(--space-4)}
.ef-confirm__btn{max-width:100%;min-height:30px;padding:0 var(--space-3);border-radius:var(--radius-sm);border:1px solid var(--border-strong);background:var(--surface-card);cursor:pointer;font-family:var(--font-sans);font-size:var(--text-sm);font-weight:600;color:var(--text-primary);transition:background var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-confirm__btn:hover{background:var(--surface-subtle)}}
.ef-confirm__btn:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-confirm__btn--accept{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast)}
@media (hover:hover){.ef-confirm__btn--accept:hover{background:var(--accent-hover)}}
.ef-confirm--danger .ef-confirm__btn--accept{background:var(--status-danger-solid);border-color:var(--status-danger-solid);color:var(--status-danger-on-solid)}
.ef-confirm__status{display:flex;align-items:center;gap:var(--space-2);padding:var(--space-3) var(--space-4) var(--space-3);font-size:var(--text-sm);color:var(--text-secondary)}
.ef-confirm__status--approved{color:var(--success-600,var(--text-secondary))}
.ef-confirm__status--rejected{color:var(--text-muted)}
@media (pointer:coarse){.ef-confirm__btn{min-height:var(--tap-min)}}
.ef-confirm__btn:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { approve: 'Approve', reject: 'Reject', approved: 'Approved. Continuing.', rejected: 'Rejected. The agent will skip this.' },
  id: { approve: 'Setujui', reject: 'Tolak', approved: 'Disetujui. Melanjutkan.', rejected: 'Ditolak. Agen akan melewati langkah ini.' },
};
export function Confirmation({ title, description, tone = 'default', status, defaultStatus, onStatusChange, icon, approveLabel, rejectLabel, approvedNote, rejectedNote, lang = 'en', children, style, className, ...rest }) {
  injectEfCss('ef-css-confirm', CSS);
  const text = labelsFor(LABELS, lang, { approve: approveLabel, reject: rejectLabel, approved: approvedNote, rejected: rejectedNote });
  const [un, setUn] = React.useState(defaultStatus ?? 'pending');
  const controlled = status;
  const cur = controlled !== undefined ? controlled : un;
  const set = next => {
    if (controlled === undefined) setUn(next);
    onStatusChange?.(next);
  };
  const settled = cur !== 'pending';
  return (
    <div {...rest} role="group" className={`ef-confirm${tone === 'danger' ? ' ef-confirm--danger' : ''}${settled ? ' ef-confirm--settled' : ''}${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-confirm__head">
        <span className="ef-confirm__icon"><Icon name={icon || (tone === 'danger' ? triangleAlertGlyph : shieldCheckGlyph)} size={16} /></span>
        <span className="ef-confirm__title">{title}</span>
      </div>
      {description ? <div className="ef-confirm__desc">{description}</div> : null}
      {children ? <div className="ef-confirm__content">{children}</div> : null}
      {cur === 'pending' ? (
        <div className="ef-confirm__actions">
          <button type="button" className="ef-confirm__btn" onClick={() => set('rejected')}>{text.reject}</button>
          <button type="button" className="ef-confirm__btn ef-confirm__btn--accept" onClick={() => set('approved')}>{text.approve}</button>
        </div>
      ) : (
        <div className={`ef-confirm__status ef-confirm__status--${cur}`}>
          <Icon name={cur === 'approved' ? circleCheckGlyph : circleAlertGlyph} size={16} />
          {cur === 'approved' ? text.approved : text.rejected}
        </div>
      )}
    </div>
  );
}
