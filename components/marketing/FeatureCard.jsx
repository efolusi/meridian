'use client';
import React from 'react';
import { injectEfCss, renderLink, useLinkSite } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { arrowRightGlyph } from '../runtime/glyphs.jsx';

// The card of the approved product pages: 22px corners, the small shadow, 32px padding (24px on a phone), a 48px icon disc
// in the accent tint with 14px corners (--radius-disc) and a 22px glyph (--icon-disc).
// Every card keeps a 1px edge: some tone fills sit near the page colour in one theme. The older tones draw
// --border-default; the card tones draw their own outline token, measured against the page in design-tokens.
const CARD_TONES = ['cocoa', 'copper', 'sand', 'olive'];
const TONES = ['peach', 'band', 'amber', ...CARD_TONES];
const CSS = `
.ef-feature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:var(--space-6)}
.ef-feature-card{position:relative;display:flex;flex-direction:column;gap:var(--space-4);min-height:100%;padding:var(--space-8);overflow:hidden;border:1px solid var(--border-default);border-radius:var(--radius-lg);background:var(--surface-card);box-shadow:var(--shadow-sm);color:var(--text-primary);text-decoration:none;transition:transform var(--dur-base) var(--ease-enter),box-shadow var(--dur-base) var(--ease-enter),border-color var(--dur-base) var(--ease-enter)}
@media (max-width:767px){.ef-feature-card{padding:var(--space-6)}}
.ef-feature-card[data-tone="peach"]{background:var(--tone-peach-fill);color:var(--tone-peach-on-fill)}
.ef-feature-card[data-tone="band"]{background:var(--tone-band-fill);color:var(--tone-band-on-fill)}
.ef-feature-card[data-tone="amber"]{background:var(--tone-amber-fill);color:var(--tone-amber-on-fill)}
.ef-feature-card[data-tone="cocoa"]{background:var(--tone-cocoa-fill);color:var(--tone-cocoa-on-fill);border-color:var(--tone-cocoa-outline)}
.ef-feature-card[data-tone="cocoa"] .ef-feature-card__icon{border-radius:var(--radius-full);background:var(--tone-cocoa-disc);color:var(--tone-cocoa-on-disc)}
.ef-feature-card[data-tone="copper"]{background:var(--tone-copper-fill);color:var(--tone-copper-on-fill);border-color:var(--tone-copper-outline)}
.ef-feature-card[data-tone="copper"] .ef-feature-card__icon{border-radius:var(--radius-full);background:var(--tone-copper-disc);color:var(--tone-copper-on-disc)}
.ef-feature-card[data-tone="sand"]{background:var(--tone-sand-fill);color:var(--tone-sand-on-fill);border-color:var(--tone-sand-outline)}
.ef-feature-card[data-tone="sand"] .ef-feature-card__icon{border-radius:var(--radius-full);background:var(--tone-sand-disc);color:var(--tone-sand-on-disc)}
.ef-feature-card[data-tone="olive"]{background:var(--tone-olive-fill);color:var(--tone-olive-on-fill);border-color:var(--tone-olive-outline)}
.ef-feature-card[data-tone="olive"] .ef-feature-card__icon{border-radius:var(--radius-full);background:var(--tone-olive-disc);color:var(--tone-olive-on-disc)}
@media (hover:hover){a.ef-feature-card:hover{transform:translateY(calc(-1 * var(--space-0-5)));box-shadow:var(--shadow-md)}}
@media (hover:hover){a.ef-feature-card:not([data-tone]):hover{border-color:var(--border-strong)}}
/* No hover rule sets a colour: the card and tone rules already beat the :where(a:hover) link colour, so a card keeps its ink. */
a.ef-feature-card:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-feature-card__icon{display:inline-flex;align-items:center;justify-content:center;flex:none;width:var(--space-12);height:var(--space-12);border-radius:var(--radius-disc);background:var(--accent-subtle);color:var(--accent-subtle-fg)}
.ef-feature-card[data-tone="peach"] .ef-feature-card__icon,.ef-feature-card[data-tone="amber"] .ef-feature-card__icon{background:var(--surface-card);color:var(--text-primary)}
.ef-feature-card[data-tone="band"] .ef-feature-card__icon{background:var(--tone-band-on-fill);color:var(--tone-band-fill)}
.ef-feature-card__title{margin:0;font-family:var(--font-display);font-size:var(--text-2xl);font-weight:var(--weight-semibold);line-height:var(--leading-snug);letter-spacing:var(--tracking-tight)}
.ef-feature-card__body{margin:0;font-size:var(--text-md);line-height:var(--leading-normal)}
/* The body sits 8px under the title, as on every approved card; the other parts keep the 16px gap. */
.ef-feature-card__title+.ef-feature-card__body{margin-top:calc(var(--space-2) - var(--space-4))}
.ef-feature-card:not([data-tone]) .ef-feature-card__body{color:var(--text-secondary)}
.ef-feature-card>.ef-badge{align-self:flex-start}
.ef-feature-card__head{display:flex;align-items:center;justify-content:space-between;gap:var(--space-3)}
.ef-feature-card[data-tone="cocoa"] .ef-badge--soon,.ef-feature-card[data-tone="cocoa"] .ef-badge--soon-quiet{border-color:var(--tone-cocoa-edge);color:var(--tone-cocoa-on-fill)}
.ef-feature-card[data-tone="copper"] .ef-badge--soon,.ef-feature-card[data-tone="copper"] .ef-badge--soon-quiet{border-color:var(--tone-copper-edge);color:var(--tone-copper-on-fill)}
.ef-feature-card[data-tone="sand"] .ef-badge--soon,.ef-feature-card[data-tone="sand"] .ef-badge--soon-quiet{border-color:var(--tone-sand-edge);color:var(--tone-sand-on-fill)}
.ef-feature-card[data-tone="olive"] .ef-badge--soon,.ef-feature-card[data-tone="olive"] .ef-badge--soon-quiet{border-color:var(--tone-olive-edge);color:var(--tone-olive-on-fill)}
.ef-feature-card[data-tone="peach"] .ef-badge--soon,.ef-feature-card[data-tone="peach"] .ef-badge--soon-quiet{color:var(--tone-peach-on-fill)}
.ef-feature-card[data-tone="band"] .ef-badge--soon,.ef-feature-card[data-tone="band"] .ef-badge--soon-quiet{color:var(--tone-band-on-fill)}
.ef-feature-card[data-tone="amber"] .ef-badge--soon,.ef-feature-card[data-tone="amber"] .ef-badge--soon-quiet{color:var(--tone-amber-on-fill)}
.ef-feature-card__cta{display:inline-flex;align-items:center;gap:var(--space-1);margin-top:auto;padding-top:var(--space-3);font-weight:var(--weight-semibold)}
@media (prefers-reduced-motion:reduce){.ef-feature-card{transition:none}@media (hover:hover){a.ef-feature-card:hover{transform:none}}}
`;

export const FeatureGrid = React.forwardRef(function FeatureGrid({ className, ...rest }, ref) {
  injectEfCss('ef-css-feature', CSS);
  return <div {...rest} ref={ref} data-slot="feature-grid" className={`ef-feature-grid${className ? ` ${className}` : ''}`} />;
});

export const FeatureCard = React.forwardRef(function FeatureCard(
  { href, external, icon, title, body, cta, badge, tone = 'default', as: Heading = 'h3', className, children, ...rest },
  ref,
) {
  injectEfCss('ef-css-feature', CSS);
  const site = useLinkSite(rest.lang);
  const iconNode = icon ? <span className="ef-feature-card__icon" aria-hidden="true"><Icon name={icon} size={22} /></span> : null;
  const root = {
    ...rest,
    ref,
    'data-slot': 'feature-card',
    'data-tone': TONES.includes(tone) ? tone : undefined,
    className: `ef-feature-card${className ? ` ${className}` : ''}`,
  };
  const content = (
    <>
      {badge ? (
        <div className="ef-feature-card__head">
          {iconNode}
          {badge}
        </div>
      ) : (
        iconNode
      )}
      <Heading className="ef-feature-card__title">{title}</Heading>
      {body ? <p className="ef-feature-card__body">{body}</p> : null}
      {children}
      {cta ? <span className="ef-feature-card__cta">{cta}<Icon name={arrowRightGlyph} size={16} /></span> : null}
    </>
  );
  return href ? renderLink(undefined, { ...root, site, external, href }, content) : <div {...root}>{content}</div>;
});
