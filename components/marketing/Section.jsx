'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';

// SectionHead places a heading in one of five named ways (no free CSS). stacked: above its content on the left edge.
// row: the heading on the left, one link, action or lead line on the right, centred on each other. beside and
// beside-mirrored: a text block next to a visual; the text column is centred on the visual when it is shorter and
// starts at the top when it is as tall or taller (align-self:center does both), and the text stays first in reading
// and tab order when mirrored. hero: centred, for a hero or a short statement.
// --section-y comes from landing.css, which steps it down on smaller screens.
// band and band-strong paint the whole section. band-dark is the panel of apps or plans further down a page:
// a raised card inside the container (design-tokens docs/tones.md), so the section keeps the page ground.
const TONES = ['band', 'band-strong', 'band-dark'];
const CSS = `
.ef-section{padding-block:var(--section-y,var(--space-24));color:var(--text-primary)}
.ef-section[data-ruled]{border-top:1px solid var(--border-default)}
.ef-section[data-tone="band"]{background:var(--surface-brand);color:var(--text-on-brand)}
.ef-section[data-tone="band-strong"]{background:var(--tone-band-strong-fill);color:var(--tone-band-strong-on-fill)}
.ef-section[data-tone="band-strong"] .ef-btn--primary{background:var(--tone-band-strong-action);border-color:var(--tone-band-strong-action);color:var(--tone-band-strong-on-action);--ef-btn-ink:var(--tone-band-strong-on-action);--ef-btn-fill:var(--tone-band-strong-action)}
@media (hover:hover){.ef-section[data-tone="band-strong"] .ef-btn--primary:hover{background:color-mix(in oklch,var(--tone-band-strong-action) 88%,var(--tone-band-strong-on-action))}}
.ef-section[data-tone="band-strong"] .ef-btn--primary:active{background:color-mix(in oklch,var(--tone-band-strong-action) 80%,var(--tone-band-strong-on-action))}
.ef-section[data-tone="band-strong"] .ef-btn--primary:is(:disabled,[aria-disabled="true"],[data-disabled]):not([data-loading]){opacity:.45}
.ef-section[data-tone="band-strong"] .ef-btn--secondary{border-color:var(--tone-band-strong-edge);color:var(--tone-band-strong-on-fill);--ef-btn-ink:var(--tone-band-strong-on-fill);--ef-btn-fill:var(--tone-band-strong-fill)}
@media (hover:hover){.ef-section[data-tone="band-strong"] .ef-btn--secondary:hover{background:color-mix(in oklch,var(--tone-band-strong-on-fill) 8%,transparent)}}
.ef-section[data-tone="band-strong"] .ef-btn--ghost{color:var(--tone-band-strong-on-fill)}
.ef-section[data-tone="band-strong"] .ef-hero{color:inherit}
.ef-section[data-tone="band-strong"] .ef-hero__sub{color:var(--tone-band-strong-muted)}
.ef-section[data-tone="band-dark"] .ef-section__panel{position:relative;padding:var(--space-16);border-radius:var(--radius-xl);background:var(--tone-band-dark-fill);color:var(--tone-band-dark-on-fill);box-shadow:var(--shadow-lg)}
@media (max-width:639px){.ef-section[data-tone="band-dark"] .ef-section__panel{padding:var(--space-6)}}
.ef-section[data-tone="band-dark"] .ef-btn--primary{background:var(--tone-band-dark-action);border-color:var(--tone-band-dark-action);color:var(--tone-band-dark-on-action);--ef-btn-ink:var(--tone-band-dark-on-action);--ef-btn-fill:var(--tone-band-dark-action)}
@media (hover:hover){.ef-section[data-tone="band-dark"] .ef-btn--primary:hover{background:color-mix(in oklch,var(--tone-band-dark-action) 88%,var(--tone-band-dark-on-action))}}
.ef-section[data-tone="band-dark"] .ef-btn--primary:active{background:color-mix(in oklch,var(--tone-band-dark-action) 80%,var(--tone-band-dark-on-action))}
.ef-section[data-tone="band-dark"] .ef-btn--primary:is(:disabled,[aria-disabled="true"],[data-disabled]):not([data-loading]){opacity:.45}
.ef-section[data-tone="band-dark"] .ef-btn--secondary{border-color:var(--tone-band-dark-edge);color:var(--tone-band-dark-on-fill);--ef-btn-ink:var(--tone-band-dark-on-fill);--ef-btn-fill:var(--tone-band-dark-fill)}
@media (hover:hover){.ef-section[data-tone="band-dark"] .ef-btn--secondary:hover{background:color-mix(in oklch,var(--tone-band-dark-on-fill) 8%,transparent)}}
.ef-section[data-tone="band-dark"] .ef-btn--ghost{color:var(--tone-band-dark-on-fill)}
.ef-section[data-tone="band-dark"] .ef-feature-card:not([data-tone]){background:color-mix(in oklch,var(--tone-band-dark-on-fill) 6%,transparent);border-color:color-mix(in oklch,var(--tone-band-dark-on-fill) 16%,transparent);color:var(--tone-band-dark-on-fill)}
.ef-section[data-tone="band-dark"] .ef-feature-card:not([data-tone]) .ef-feature-card__icon{border-radius:var(--radius-full);background:color-mix(in oklch,var(--tone-band-dark-muted) 18%,transparent);color:var(--tone-band-dark-muted)}
.ef-section[data-tone="band-dark"] .ef-feature-card:not([data-tone]) .ef-feature-card__body{color:inherit}
.ef-section[data-tone="band-dark"] .ef-badge--outline{border-color:var(--tone-band-dark-edge);color:var(--tone-band-dark-on-fill)}
.ef-section[data-tone="band-dark"] .ef-badge--soon{border-color:var(--tone-band-dark-edge);color:var(--tone-band-dark-on-fill)}
.ef-section[data-tone="band-strong"] .ef-badge--soon{border-color:var(--tone-band-strong-edge);color:var(--tone-band-strong-on-fill)}
.ef-section[data-tone="band"] .ef-badge--soon{border-color:var(--text-on-brand-muted);color:var(--text-on-brand)}
.ef-section__inner{width:100%;max-width:var(--container-max);margin-inline:auto;padding-inline:var(--space-6)}
.ef-section-head{display:flex;flex-direction:column;gap:var(--space-3);overflow-wrap:break-word;max-width:var(--container-text)}
.ef-section-head__text{display:flex;flex-direction:column;gap:var(--space-3);min-width:0;max-width:var(--container-text)}
.ef-section-head[data-placement="row"]{flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;column-gap:var(--space-8);row-gap:var(--space-4);max-width:none}
.ef-section-head__aside{flex:0 1 auto;min-width:0;max-width:var(--container-text)}
.ef-section-head:is([data-placement="beside"],[data-placement="beside-mirrored"]){display:grid;grid-template-columns:minmax(0,1fr);row-gap:var(--space-8);max-width:none}
.ef-section-head__visual{min-width:0}
@media (min-width:1024px){.ef-section-head:is([data-placement="beside"],[data-placement="beside-mirrored"]){grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:var(--space-12)}.ef-section-head:is([data-placement="beside"],[data-placement="beside-mirrored"]) .ef-section-head__text{grid-column:1;grid-row:1;align-self:center}.ef-section-head:is([data-placement="beside"],[data-placement="beside-mirrored"]) .ef-section-head__visual{grid-column:2;grid-row:1;align-self:start}.ef-section-head[data-placement="beside-mirrored"] .ef-section-head__text{grid-column:2}.ef-section-head[data-placement="beside-mirrored"] .ef-section-head__visual{grid-column:1}}
.ef-section-head[data-placement="hero"]{margin-inline:auto;text-align:center;align-items:center}
.ef-section-head__eyebrow{margin:0;font-family:var(--font-mono);font-size:var(--text-xs);font-weight:var(--weight-medium);letter-spacing:var(--tracking-wide);text-transform:uppercase;color:var(--text-muted)}
.ef-section-head__title{margin:0;font-family:var(--font-display);font-size:clamp(var(--text-3xl),3.4vw,var(--text-4xl));font-weight:var(--weight-semibold);line-height:var(--leading-tight);letter-spacing:var(--tracking-tight);text-wrap:balance}
.ef-section-head__lede{margin:0;font-size:var(--text-lg);line-height:var(--leading-relaxed);color:var(--text-secondary);text-wrap:pretty}
.ef-section[data-tone="band"] .ef-section-head__eyebrow,.ef-section[data-tone="band"] .ef-section-head__lede{color:var(--text-on-brand-muted)}
.ef-section[data-tone="band-strong"] .ef-section-head__eyebrow,.ef-section[data-tone="band-strong"] .ef-section-head__lede{color:var(--tone-band-strong-muted)}
.ef-section[data-tone="band-dark"] :is(.ef-section-head__eyebrow,.ef-section-head__lede){color:var(--tone-band-dark-muted)}
`;

export const Section = React.forwardRef(function Section(
  { tone = 'default', ruled = false, className, children, ...rest },
  ref,
) {
  injectEfCss('ef-css-section', CSS);
  return (
    <section
      {...rest}
      ref={ref}
      data-slot="section"
      data-tone={TONES.includes(tone) ? tone : 'default'}
      data-ruled={ruled ? '' : undefined}
      className={`ef-section${className ? ` ${className}` : ''}`}
    >
      <div className="ef-section__inner">
        {tone === 'band-dark' ? <div className="ef-section__panel">{children}</div> : children}
      </div>
    </section>
  );
});

// A placement that is missing its second part (row with nothing on the right, beside with no visual) draws stacked.
function placementOf(placement, side, visual) {
  if (placement === 'row') return side ? 'row' : 'stacked';
  if (placement === 'beside' || placement === 'beside-mirrored') return visual ? placement : 'stacked';
  return placement === 'hero' ? 'hero' : 'stacked';
}

export const SectionHead = React.forwardRef(function SectionHead(
  { eyebrow, title, lede, placement = 'stacked', aside, visual, as: Heading = 'h2', className, children, ...rest },
  ref,
) {
  injectEfCss('ef-css-section', CSS);
  const shape = placementOf(placement, aside ?? (placement === 'row' ? lede : null), visual);
  const leadUnder = lede && !(shape === 'row' && aside == null);
  const text = (
    <>
      {eyebrow ? <p className="ef-section-head__eyebrow">{eyebrow}</p> : null}
      <Heading className="ef-section-head__title">{title}</Heading>
      {leadUnder ? <p className="ef-section-head__lede">{lede}</p> : null}
      {children}
    </>
  );
  return (
    <div
      {...rest}
      ref={ref}
      data-slot="section-head"
      data-placement={shape}
      className={`ef-section-head${className ? ` ${className}` : ''}`}
    >
      {shape === 'stacked' || shape === 'hero' ? text : <div className="ef-section-head__text">{text}</div>}
      {shape === 'row' ? (
        <div className="ef-section-head__aside">
          {aside == null ? <p className="ef-section-head__lede">{lede}</p> : aside}
        </div>
      ) : null}
      {shape === 'beside' || shape === 'beside-mirrored' ? (
        <div className="ef-section-head__visual">{visual}</div>
      ) : null}
    </div>
  );
});
