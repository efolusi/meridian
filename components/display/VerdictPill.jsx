'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { banGlyph, circleCheckGlyph } from '../runtime/glyphs.jsx';

// The pill's ground is the status colour at --opacity-pill over the card (--opacity-increased under more contrast),
// so it is opaque: the word keeps its ratio on a hovered or selected row. The pill is a mark, not a control: no tab
// stop, no hover, no motion. The icon side is 2px narrower than the word side (optical).
const CSS = `
.ef-verdict{--ef-verdict-t:var(--opacity-pill);display:inline-flex;align-items:center;gap:var(--space-2);min-width:0;max-width:100%;vertical-align:middle}
.ef-verdict__pill{display:inline-flex;align-items:center;gap:var(--space-1);flex:none;min-height:20px;padding:0 var(--space-2) 0 var(--space-1-5);border-radius:var(--radius-full);outline:1px solid transparent;outline-offset:-1px;font-size:var(--text-2xs);line-height:16px;font-weight:var(--weight-medium);white-space:nowrap;color:var(--ef-verdict-c);background:color-mix(in srgb,var(--ef-verdict-c) calc(var(--ef-verdict-t) * 100%),var(--surface-card))}
.ef-verdict__pill>[data-icon]{flex:none;width:12px;height:12px}
.ef-verdict--allow{--ef-verdict-c:var(--status-success-solid)}
.ef-verdict--deny{--ef-verdict-c:var(--status-danger-solid)}
.ef-verdict__cap{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--text-xs);line-height:16px;color:var(--text-muted)}
.ef-verdict__sep{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.ef-verdict--loading .ef-verdict__pill{width:72px;background:var(--surface-sunken)}
.ef-verdict__bar{width:48px;height:8px;border-radius:var(--radius-xs);background:var(--surface-sunken)}
@media (prefers-contrast:more){.ef-verdict{--ef-verdict-t:var(--opacity-increased)}}
`;

// One form per language; another language falls back to the English word, marked as English.
const WORDS = {
  en: { allow: 'Allowed', deny: 'Denied' },
  id: { allow: 'Diizinkan', deny: 'Ditolak' },
};
function verdictWord(verdict, lang) {
  const code = String(lang || 'en')
    .split('-')[0]
    .toLowerCase();
  if (WORDS[code]) return WORDS[code][verdict];
  return lang ? <span lang="en">{WORDS.en[verdict]}</span> : WORDS.en[verdict];
}

export const VerdictPill = React.forwardRef(function VerdictPill(
  { verdict = 'allow', caption, loading = false, className, ...props },
  ref,
) {
  injectEfCss('ef-css-verdict', CSS);
  const kind = verdict === 'deny' ? 'deny' : 'allow';
  const classes = `ef-verdict ${loading ? 'ef-verdict--loading' : `ef-verdict--${kind}`}${className ? ' ' + className : ''}`;

  if (loading) {
    return (
      <span {...props} ref={ref} data-slot="verdict-pill" className={classes} aria-hidden="true">
        <span className="ef-verdict__pill" />
        <span className="ef-verdict__bar" />
      </span>
    );
  }

  return (
    <span {...props} ref={ref} data-slot="verdict-pill" data-verdict={kind} className={classes}>
      <span className="ef-verdict__pill">
        <Icon name={kind === 'deny' ? banGlyph : circleCheckGlyph} size={12} />
        <span className="ef-verdict__word">{verdictWord(kind, props.lang)}</span>
      </span>
      {caption ? (
        <>
          <span className="ef-verdict__sep">, </span>
          <span className="ef-verdict__cap" title={caption}>
            {caption}
          </span>
        </>
      ) : null}
    </span>
  );
});
