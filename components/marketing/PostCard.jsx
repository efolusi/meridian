'use client';
import React from 'react';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';

// A made thing shown on a marketing page: a post with its text and image, or the file a tool wrote.
// A card tone paints it from the --tone-* tokens; without one it is a plain card.
const TONES = ['cocoa', 'copper', 'sand', 'olive'];
const CSS = `
.ef-postcard{display:flex;flex-direction:column;gap:var(--space-3);min-width:0;margin:0;padding:var(--space-4);border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card);color:var(--text-primary);--ef-pc-muted:var(--text-muted);--ef-pc-disc:var(--surface-sunken);--ef-pc-on-disc:var(--text-primary)}
.ef-postcard[data-tone="cocoa"]{padding:var(--space-5);border-radius:var(--radius-lg);background:var(--tone-cocoa-fill);color:var(--tone-cocoa-on-fill);border-color:var(--tone-cocoa-outline);--ef-pc-muted:var(--tone-cocoa-muted);--ef-pc-disc:var(--tone-cocoa-disc);--ef-pc-on-disc:var(--tone-cocoa-on-disc)}
.ef-postcard[data-tone="copper"]{padding:var(--space-5);border-radius:var(--radius-lg);background:var(--tone-copper-fill);color:var(--tone-copper-on-fill);border-color:var(--tone-copper-outline);--ef-pc-muted:var(--tone-copper-muted);--ef-pc-disc:var(--tone-copper-disc);--ef-pc-on-disc:var(--tone-copper-on-disc)}
.ef-postcard[data-tone="sand"]{padding:var(--space-5);border-radius:var(--radius-lg);background:var(--tone-sand-fill);color:var(--tone-sand-on-fill);border-color:var(--tone-sand-outline);--ef-pc-muted:var(--tone-sand-muted);--ef-pc-disc:var(--tone-sand-disc);--ef-pc-on-disc:var(--tone-sand-on-disc)}
.ef-postcard[data-tone="olive"]{padding:var(--space-5);border-radius:var(--radius-lg);background:var(--tone-olive-fill);color:var(--tone-olive-on-fill);border-color:var(--tone-olive-outline);--ef-pc-muted:var(--tone-olive-muted);--ef-pc-disc:var(--tone-olive-disc);--ef-pc-on-disc:var(--tone-olive-on-disc)}
.ef-postcard[data-tone="cocoa"] .ef-badge--soon{border-color:var(--tone-cocoa-edge);color:var(--tone-cocoa-on-fill)}
.ef-postcard[data-tone="copper"] .ef-badge--soon{border-color:var(--tone-copper-edge);color:var(--tone-copper-on-fill)}
.ef-postcard[data-tone="sand"] .ef-badge--soon{border-color:var(--tone-sand-edge);color:var(--tone-sand-on-fill)}
.ef-postcard[data-tone="olive"] .ef-badge--soon{border-color:var(--tone-olive-edge);color:var(--tone-olive-on-fill)}
.ef-postcard__head{display:flex;align-items:center;gap:var(--space-2);min-width:0}
.ef-postcard__disc{display:inline-grid;place-items:center;flex:none;width:var(--control-h-md);height:var(--control-h-md);border-radius:var(--radius-full);background:var(--ef-pc-disc);color:var(--ef-pc-on-disc)}
.ef-postcard__label{min-width:0;font-weight:var(--weight-semibold);overflow-wrap:anywhere}
.ef-postcard__path{font-family:var(--font-mono);font-size:var(--text-sm);font-weight:var(--weight-medium)}
.ef-postcard__meta{flex:none;max-width:50%;margin-inline-start:auto;overflow:hidden;color:var(--ef-pc-muted);font-size:var(--text-sm);white-space:nowrap;text-overflow:ellipsis}
.ef-postcard__text{margin:0;font-size:var(--text-lg);line-height:var(--leading-normal);overflow-wrap:anywhere}
.ef-postcard__file{margin:0;padding:var(--space-3);overflow-x:auto;border-radius:var(--radius-sm);background:color-mix(in oklch,currentColor 8%,transparent);font-family:var(--font-mono);font-size:var(--text-xs);line-height:var(--leading-relaxed);white-space:pre-wrap;overflow-wrap:anywhere}
.ef-postcard__media{position:relative;overflow:hidden;border-radius:var(--radius-sm);background:var(--surface-sunken)}
.ef-postcard__media>:not(.ef-postcard__alt){display:block;width:100%}
.ef-postcard__media>img{height:auto}
.ef-postcard__alt{position:absolute;inset-block-end:var(--space-2);inset-inline-start:var(--space-2);padding:0 var(--space-1);border-radius:var(--radius-xs);background:var(--surface-inverse);color:var(--text-inverse);font-size:var(--text-3xs);font-weight:var(--weight-bold);letter-spacing:var(--tracking-wide);line-height:var(--leading-normal)}
.ef-postcard__foot{margin:0;margin-top:auto;color:var(--ef-pc-muted);font-size:var(--text-sm);overflow-wrap:anywhere}
.ef-postcard__facts{display:grid;gap:var(--space-2);margin:0;padding-top:var(--space-3);border-top:1px solid color-mix(in oklch,currentColor 18%,transparent);font-size:var(--text-md)}
.ef-postcard__facts dt{color:var(--ef-pc-muted);font-size:var(--text-sm)}
.ef-postcard__facts dd{margin:0;overflow-wrap:anywhere}
.ef-postcard[data-size="compact"]{gap:var(--space-2);padding:var(--space-3) var(--space-4);border-radius:var(--radius-md)}
.ef-postcard[data-size="compact"] .ef-postcard__text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:var(--text-md)}
.ef-postcard[data-size="compact"] .ef-postcard__file{padding:var(--space-2) var(--space-3);font-size:var(--text-xs)}
.ef-postcard__row{display:flex;align-items:center;gap:var(--space-2);min-width:0;margin-top:auto;color:var(--ef-pc-muted);font-size:var(--text-sm)}
.ef-postcard__row .ef-postcard__media{display:grid;place-items:center;flex:none;width:var(--space-8);height:var(--space-6);border-radius:var(--radius-xs)}
.ef-postcard__row .ef-postcard__alt{position:static;flex:none}
`;

const cx = (base, className) => base + (className ? ` ${className}` : '');

// The ALT mark on an image with alt text: a convention readers know from social posts, the same in both languages.
const LABELS = {
  en: { alt: 'ALT' },
  id: { alt: 'ALT' },
};
export const PostCard = React.forwardRef(function PostCard(
  {
    variant = 'post',
    tone,
    icon,
    label,
    meta,
    text,
    media,
    mediaAlt,
    altChip = true,
    fileName,
    footer,
    facts,
    size = 'default',
    lang = 'en',
    labels,
    className,
    children,
    ...rest
  },
  ref,
) {
  injectEfCss('ef-css-postcard', CSS);
  const words = labelsFor(LABELS, lang, labels);
  const isFile = variant === 'file';
  const name = label || (isFile && fileName ? <code className="ef-postcard__path">{fileName}</code> : null);
  const showHead = icon || name || meta;
  const compact = size === 'compact';
  const hasMedia = media && mediaAlt;
  const chip = altChip ? (
    <span className="ef-postcard__alt" aria-hidden="true">
      {words.alt}
    </span>
  ) : null;
  return (
    <article
      {...rest}
      ref={ref}
      data-slot="post-card"
      data-variant={isFile ? 'file' : 'post'}
      data-size={compact ? 'compact' : undefined}
      data-tone={TONES.includes(tone) ? tone : undefined}
      className={cx('ef-postcard', className)}
    >
      {showHead ? (
        <header className="ef-postcard__head">
          {icon ? (
            <span className="ef-postcard__disc" aria-hidden="true">
              <Icon name={icon} size={16} />
            </span>
          ) : null}
          {name ? <span className="ef-postcard__label">{name}</span> : null}
          {meta ? <span className="ef-postcard__meta">{meta}</span> : null}
        </header>
      ) : null}
      {isFile && compact && fileName ? <p className="ef-postcard__file">{fileName}</p> : null}
      {text != null && text !== '' && !(isFile && compact) ? (
        isFile ? (
          <pre className="ef-postcard__file">
            <code>{text}</code>
          </pre>
        ) : (
          <p className="ef-postcard__text">{text}</p>
        )
      ) : null}
      {hasMedia && !compact ? (
        <div className="ef-postcard__media" role="img" aria-label={mediaAlt}>
          {media}
          {chip}
        </div>
      ) : null}
      {children}
      {hasMedia && compact ? (
        // A div, not a p: the media is any art, often a block, and a block inside a p is invalid HTML.
        <div className="ef-postcard__row">
          <div className="ef-postcard__media" role="img" aria-label={mediaAlt}>
            {media}
          </div>
          {chip}
          {footer ? <span>{footer}</span> : null}
        </div>
      ) : footer ? (
        <p className="ef-postcard__foot">{footer}</p>
      ) : null}
      {facts && facts.length ? (
        <dl className="ef-postcard__facts">
          {facts.map((f, i) => (
            <div key={i}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </article>
  );
});
