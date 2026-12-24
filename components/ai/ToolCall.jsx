'use client';
import React from 'react';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { chevronDownGlyph, circleAlertGlyph, circleCheckGlyph, clockGlyph, loaderCircleGlyph, shieldCheckGlyph, wrenchGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-toolcall{border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);overflow:hidden;transition:border-color var(--dur-fast) var(--ease-enter),box-shadow var(--dur-fast) var(--ease-enter)}
.ef-toolcall--approval{border-color:var(--accent-subtle-border);box-shadow:0 0 0 2px var(--accent-subtle)}
.ef-toolcall--busy{border-color:var(--accent-subtle-border)}
.ef-toolcall--danger{border-color:var(--danger-300,var(--danger-600))}
.ef-toolcall__head{display:flex;align-items:center;gap:var(--space-2);width:100%;padding:var(--space-2) var(--space-3);border:none;background:none;cursor:pointer;text-align:start;font-family:var(--font-mono);font-size:var(--text-sm);color:var(--text-primary);transition:background-color var(--dur-fast) var(--ease-enter)}
.ef-toolcall__head:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-toolcall--pending .ef-toolcall__head{animation:ef-toolcall-pulse 1.4s var(--ease-enter) infinite}
@keyframes ef-toolcall-pulse{0%,100%{opacity:1}50%{opacity:var(--ef-pulse-floor)}}
.ef-toolcall__icon{display:inline-flex;color:var(--text-muted)}
.ef-toolcall__verb{color:var(--text-muted);font-family:var(--font-sans);font-size:var(--text-sm)}
.ef-toolcall__label{display:flex;flex-direction:column;min-width:0}
.ef-toolcall__head:has(.ef-toolcall__summary){align-items:flex-start}
.ef-toolcall__summary{color:var(--text-muted);font-size:var(--text-xs);line-height:var(--leading-normal);overflow-wrap:anywhere}
.ef-toolcall__state{margin-inline-start:auto;display:inline-flex;align-items:center;gap:var(--space-2);font-family:var(--font-sans);font-size:var(--text-xs);font-weight:500;flex:none}
.ef-toolcall__state--pending{color:var(--text-muted)}
.ef-toolcall__state--approval{color:var(--accent-subtle-fg)}
.ef-toolcall__state--busy{color:var(--text-secondary)}
.ef-toolcall__state--success{color:var(--success-600,var(--text-secondary))}
.ef-toolcall__state--danger{color:var(--status-danger-text)}
.ef-toolcall__spin{display:inline-flex;animation:ef-toolcall-spin var(--dur-spin) linear infinite}
@keyframes ef-toolcall-spin{to{transform:rotate(360deg)}}
.ef-toolcall__chev{display:inline-flex;color:var(--text-muted);transition:transform var(--dur-base) var(--ease-enter)}
.ef-toolcall--open .ef-toolcall__chev{transform:rotate(180deg)}
.ef-toolcall__body{border-top:1px solid var(--border-default);padding:var(--space-3);display:flex;flex-direction:column;gap:var(--space-3)}
.ef-toolcall__sec{font-size:var(--text-2xs);font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted);margin-bottom:var(--space-1)}
.ef-toolcall__grid{border:1px solid var(--border-default);border-radius:var(--radius-sm);background:var(--surface-sunken);overflow:hidden;font-family:var(--font-mono);font-size:var(--text-xs)}
.ef-toolcall__row{display:grid;grid-template-columns:max-content 1fr;gap:var(--space-3);padding:var(--space-2) var(--space-3);border-top:1px solid var(--border-default)}
.ef-toolcall__row:first-child{border-top:none}
.ef-toolcall__key{color:var(--text-muted)}
.ef-toolcall__val{min-width:0;color:var(--text-secondary);white-space:pre-wrap;word-break:break-word}
.ef-toolcall--streaming .ef-toolcall__row:last-child .ef-toolcall__val{animation:ef-toolcall-pulse 1.2s var(--ease-enter) infinite}
.ef-toolcall__args{margin:0;padding:var(--space-3) var(--space-3);background:var(--surface-sunken);border:1px solid var(--border-default);border-radius:var(--radius-sm);font-family:var(--font-mono);font-size:var(--text-xs);line-height:1.6;color:var(--text-secondary);white-space:pre-wrap;word-break:break-word;max-height:256px;overflow:auto}
.ef-toolcall__result{font-size:var(--text-md);line-height:1.6;color:var(--text-secondary)}
.ef-toolcall__error{padding:var(--space-3) var(--space-3);border-radius:var(--radius-sm);background:var(--status-danger-bg);color:var(--status-danger-text);font-size:var(--text-sm);line-height:1.55}
.ef-toolcall__actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--space-2);padding-top:var(--space-0-5)}
.ef-toolcall__btn{max-width:100%;min-height:var(--control-h-sm);padding:0 var(--space-3);border-radius:var(--radius-sm);border:1px solid var(--border-strong);background:var(--surface-card);cursor:pointer;font-family:var(--font-sans);font-size:var(--text-sm);font-weight:600;color:var(--text-primary);transition:background var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-toolcall__btn:hover{background:var(--surface-subtle)}}
.ef-toolcall__btn--accept{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast)}
@media (hover:hover){.ef-toolcall__btn--accept:hover{background:var(--accent-hover)}}
.ef-toolcall__btn:focus-visible{outline:none;box-shadow:var(--focus-ring)}
@media (pointer:coarse){.ef-toolcall__btn{min-height:var(--tap-min)}}
.ef-toolcall__head:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-toolcall__btn:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
`;
const LABELS = {
  en: { pending: 'Queued', approval: 'Needs approval', busy: 'Running', success: 'Done', danger: 'Failed', verb: 'tool', input: 'Input', error: 'Error', result: 'Result', approve: 'Approve', reject: 'Reject' },
  id: { pending: 'Dalam antrean', approval: 'Perlu persetujuan', busy: 'Berjalan', success: 'Selesai', danger: 'Gagal', verb: 'tool', input: 'Input', error: 'Error', result: 'Hasil', approve: 'Setujui', reject: 'Tolak' },
};
export function ToolCall({ name, summary, status = 'busy', args, result, error, icon = wrenchGlyph, defaultOpen, streaming, onApprove, onReject, approveLabel, rejectLabel, lang = 'en', labels, children, style, className, ...rest }) {
  injectEfCss('ef-css-toolcall', CSS);
  const text = labelsFor(LABELS, lang, { ...labels, approve: approveLabel, reject: rejectLabel });
  const [open, setOpen] = React.useState(defaultOpen !== undefined ? !!defaultOpen : (status === 'danger' || status === 'approval'));
  const body = children || result;
  const entries = args != null && typeof args === 'object' && !Array.isArray(args) ? Object.entries(args) : null;
  const argText = args == null || entries ? null : typeof args === 'string' ? args : JSON.stringify(args, null, 2);
  const fmt = v => v == null ? 'null' : typeof v === 'string' ? v : typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v);
  return (
    <div {...rest} className={`ef-toolcall ef-toolcall--${status}${open ? ' ef-toolcall--open' : ''}${streaming ? ' ef-toolcall--streaming' : ''}${className ? ' ' + className : ''}`} style={style}>
      <button type="button" className="ef-toolcall__head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="ef-toolcall__icon"><Icon name={icon} size={16} /></span>
        <span className="ef-toolcall__verb">{text.verb}</span>
        <span className="ef-toolcall__label">{name}{summary ? <span className="ef-toolcall__summary">{summary}</span> : null}</span>
        <span className={`ef-toolcall__state ef-toolcall__state--${status}`}>
          {status === 'busy' ? <span className="ef-toolcall__spin"><Icon name={loaderCircleGlyph} size={12} /></span>
            : status === 'approval' ? <Icon name={shieldCheckGlyph} size={12} />
            : status === 'pending' ? <Icon name={clockGlyph} size={12} />
            : <Icon name={status === 'success' ? circleCheckGlyph : circleAlertGlyph} size={12} />}
          {text[status]}
        </span>
        <span className="ef-toolcall__chev"><Icon name={chevronDownGlyph} size={16} /></span>
      </button>
      {open ? (
        <div className="ef-toolcall__body">
          {entries && entries.length ? (
            <div><div className="ef-toolcall__sec">{text.input}</div>
              <div className="ef-toolcall__grid">
                {entries.map(([k, v]) => <div key={k} className="ef-toolcall__row"><span className="ef-toolcall__key">{k}</span><span className="ef-toolcall__val">{fmt(v)}</span></div>)}
              </div>
            </div>
          ) : argText ? <div><div className="ef-toolcall__sec">{text.input}</div><pre className="ef-toolcall__args">{argText}</pre></div> : null}
          {error ? <div><div className="ef-toolcall__sec">{text.error}</div><div className="ef-toolcall__error">{error}</div></div> : null}
          {body ? <div><div className="ef-toolcall__sec">{text.result}</div><div className="ef-toolcall__result">{body}</div></div> : null}
          {status === 'approval' && (onApprove || onReject) ? (
            <div className="ef-toolcall__actions">
              {onReject ? <button type="button" className="ef-toolcall__btn" onClick={onReject}>{text.reject}</button> : null}
              {onApprove ? <button type="button" className="ef-toolcall__btn ef-toolcall__btn--accept" onClick={onApprove}>{text.approve}</button> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
