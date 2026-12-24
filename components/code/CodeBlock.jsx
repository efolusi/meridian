'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, mergeRefs, styleRef, labelsFor } from '../runtime/runtime.jsx';
import { checkGlyph, chevronDownGlyph, chevronUpGlyph, circleAlertGlyph, copyGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-code__less{display:flex;justify-content:center;padding:0 0 var(--space-2)}
.ef-code{position:relative;background:var(--surface-code);color:var(--text-code);border:1px solid var(--border-code);border-radius:var(--radius-md);overflow:hidden}
.ef-code__head{display:flex;align-items:center;padding:var(--space-2) var(--space-2) var(--space-2) var(--space-4);border-bottom:1px solid var(--code-divider)}
.ef-code__lang{font-family:var(--font-mono);font-size:var(--text-2xs);color:var(--code-ink-subtle)}
.ef-code__copy{margin-inline-start:auto;display:inline-flex;min-height:var(--control-h-xs);align-items:center;gap:var(--space-1);border:none;background:none;cursor:pointer;color:var(--code-ink-muted);font-family:var(--font-sans);font-size:var(--text-xs);font-weight:var(--weight-semibold);padding:var(--space-1) var(--space-2);border-radius:var(--radius-sm);transition:color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-code__copy:hover{color:var(--code-ink-bright)}}
.ef-code__copy--done{color:var(--success-on-dark)}
.ef-code__copy--failed{color:var(--danger-on-dark)}
.ef-code__sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
@media (pointer:coarse){.ef-code__copy{min-height:var(--tap-min);min-width:var(--tap-min);justify-content:center}}
.ef-code pre{margin:0;padding:var(--space-4) var(--space-4);overflow-x:auto;font-family:var(--font-mono);font-size:var(--text-sm);line-height:1.6;color:var(--text-code)}
.ef-code pre:focus-visible{outline:2px solid var(--code-ink-strong);outline-offset:-2px}
.ef-code__win{position:relative;overflow:hidden;transition:height var(--dur-slow) var(--ease-enter)}
.ef-code__fade{position:absolute;inset-inline:0;bottom:0;height:56px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:var(--space-2);background:linear-gradient(to top,var(--surface-code),transparent)}
.ef-code__more{display:inline-flex;align-items:center;gap:var(--space-1);border:1px solid var(--code-edge);border-radius:var(--radius-full);background:var(--code-raised);cursor:pointer;padding:var(--space-1) var(--space-3);font-family:var(--font-sans);font-size:var(--text-xs);font-weight:var(--weight-semibold);color:var(--code-ink-strong);transition:color var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-code__more:hover{color:var(--code-ink-bright);border-color:var(--code-edge-hover)}}
.ef-code__copy:focus-visible,.ef-code__more:focus-visible{outline:none;box-shadow:var(--focus-ring)}
/* Reduced motion: nothing moves or resizes; the end state is shown at once. */
@media (prefers-reduced-motion:reduce){.ef-code__win{transition:none}}
.ef-code__copy:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:color-mix(in srgb,currentColor 14%,transparent)}
.ef-code__more:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:color-mix(in srgb,currentColor 14%,transparent)}
`;
const LABELS = {
  en: { code: 'Code', copy: 'Copy', copied: 'Copied', failed: 'Copy failed', copiedNote: 'Copied to clipboard', showAll: 'Show all', collapse: 'Collapse' },
  id: { code: 'Kode', copy: 'Salin', copied: 'Tersalin', failed: 'Gagal menyalin', copiedNote: 'Tersalin ke papan klip', showAll: 'Tampilkan semua', collapse: 'Ciutkan' },
};
export function CodeBlock({ language, title, lang = 'en', labels, children, maxHeight, clip, clipHeight = 240, style, className, ...rest }) {
  const text = labelsFor(LABELS, lang, labels);
  injectEfCss('ef-css-code', CSS);
  // 'idle' | 'done' | 'failed': only a resolved clipboard write counts as copied.
  const [copied, setCopied] = React.useState('idle');
  const timer = React.useRef(null);
  const live = React.useRef(true);
  React.useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  const [open, setOpen] = React.useState(false);
  const [full, setFull] = React.useState(null);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!clip) return;
    const el = ref.current;
    if (!el) return;
    const update = () => setFull(el.scrollHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [clip]);
  const copy = () => {
    const source = ref.current ? ref.current.textContent : '';
    const write =
      typeof navigator !== 'undefined' && navigator.clipboard
        ? navigator.clipboard.writeText(source)
        : Promise.reject(new Error('no clipboard'));
    const settle = (result) => {
      if (!live.current) return;
      setCopied(result);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied('idle'), 1600);
    };
    write.then(
      () => settle('done'),
      () => settle('failed'),
    );
  };
  // The pre scrolls sideways on a long line: it takes focus so a keyboard can scroll it (WCAG 2.1.1).
  const name = (typeof title === 'string' && title) || language || text.code;
  return (
    <div {...rest} className={`ef-code${className ? ' ' + className : ''}`} style={style}>
      <div className="ef-code__head">
        <span className="ef-code__lang">{title || language}</span>
        <button
          type="button"
          className={`ef-code__copy${copied !== 'idle' ? ' ef-code__copy--' + copied : ''}`}
          onClick={copy}
        >
          <Icon name={copied === 'done' ? checkGlyph : copied === 'failed' ? circleAlertGlyph : copyGlyph} size={12} />
          {copied === 'done' ? text.copied : copied === 'failed' ? text.failed : text.copy}
        </button>
        <span className="ef-code__sr" role="status">
          {copied === 'done' ? text.copiedNote : copied === 'failed' ? text.failed : ''}
        </span>
      </div>
      {clip ? (
        <div
          className="ef-code__win"
          ref={styleRef({
            height: full === null ? (open ? undefined : clipHeight) : open ? full : Math.min(full, clipHeight),
          })}
        >
          <pre ref={ref} tabIndex={0} role="group" aria-label={name}>
            {children}
          </pre>
          {full !== null && full > clipHeight && !open ? (
            <div className="ef-code__fade">
              <button type="button" className="ef-code__more" onClick={() => setOpen(true)}>
                <Icon name={chevronDownGlyph} size={12} />
                {text.showAll}
              </button>
            </div>
          ) : null}
          {open && full !== null && full > clipHeight ? (
            <div className="ef-code__less">
              <button type="button" className="ef-code__more" onClick={() => setOpen(false)}>
                <Icon name={chevronUpGlyph} size={12} />
                {text.collapse}
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <pre
          ref={mergeRefs(ref, styleRef({ 'max-height': maxHeight, 'overflow-y': maxHeight ? 'auto' : undefined }))}
          tabIndex={0}
          role="group"
          aria-label={name}
        >
          {children}
        </pre>
      )}
    </div>
  );
}
