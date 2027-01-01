'use client';
import React from 'react';
import { injectEfCss, mergeRefs, renderLink, useLinkSite } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { Badge } from '../display/Badge.jsx';
import { Button } from '../forms/Button.jsx';
import { Input } from '../forms/Input.jsx';
import { checkGlyph, circleCheckGlyph, clockGlyph, plusGlyph, searchGlyph } from '../runtime/glyphs.jsx';

// The full scope of a product: every tool or integration it works with, each with its mark, its name and its state.
// The server renders every item, so a page without JavaScript is the whole list; the filter bar needs a script, so it is
// hidden where scripting is off. React renders the items once and never again while filtering: a filter sets `hidden`
// on the items already in the page, only on those whose state changes, a batch per frame sized by how fast the last
// frame drew, so the work of one frame does not grow with the list. The group choice sets `hidden` on whole sections, one attribute per group.
// Each group and each item skips its own style, layout and paint while it is off screen (content-visibility:auto). A
// group's placeholder height is its rows (--ef-integrations-rows, from its item count and the column count) times the
// height of a row measured on a group already drawn (--ef-integrations-row), and is replaced by the real size once drawn.
// A Coming soon item says so in words (Badge variant="soon"); it is never faded. A dashed edge is the consumer's call
// (`edge: 'dashed'` on the item), for a tile that stands for more than one thing.
// A group card is drawn whole (content-visibility:visible): its head, line and padding are not in the row estimate a
// skipped group takes, so an estimated card would end above its last row. Cards are few; the skip matters for long lists.
const CSS = `
.ef-integrations{display:flex;flex-direction:column;gap:var(--space-6);color:var(--text-primary)}
.ef-integrations__bar{display:flex;flex-direction:column;gap:var(--space-4)}
@media (scripting:none){.ef-integrations__bar{display:none}}
.ef-integrations__bar>.ef-field{max-width:28rem}
.ef-integrations__chips{min-width:0;margin:0;padding:0;border:0}
.ef-integrations__legend{margin-block-end:var(--space-2);padding:0;font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-integrations__row{display:flex;flex-wrap:wrap;gap:var(--space-2)}
.ef-integrations__chip{position:relative;display:inline-flex;align-items:center;gap:var(--space-1-5);min-height:var(--control-h-md-plus);padding:var(--space-1-5) var(--space-3);border:1px solid var(--border-strong);border-radius:var(--radius-lg);background:var(--surface-card);color:var(--text-primary);max-width:100%;font-size:var(--text-sm);font-weight:var(--weight-medium);text-align:start;overflow-wrap:anywhere;cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (pointer:coarse){.ef-integrations__chip{min-height:var(--tap-min)}}
/* The radio lies over its whole label, unseen: a click anywhere on the button reaches it, and the label draws its states. */
.ef-integrations__chip input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit}
.ef-integrations__chip>[data-slot="icon"]{display:none;flex:none}
.ef-integrations__tally{color:var(--text-secondary);font-variant-numeric:tabular-nums}
@media (hover:hover){.ef-integrations__chip:hover{border-color:var(--border-hover);background:var(--surface-subtle)}}
.ef-integrations__chip:active{background:var(--state-pressed)}
.ef-integrations__chip:has(input:checked){border-color:var(--accent-subtle-border);background:var(--accent-subtle);color:var(--accent-subtle-fg)}
.ef-integrations__chip:has(input:checked)>[data-slot="icon"]{display:inline-flex}
.ef-integrations__chip:has(input:checked) .ef-integrations__tally{color:inherit}
@media (forced-colors:active){.ef-integrations__chip:has(input:checked){border-color:Highlight;outline:2px solid Highlight}}
/* The focused radio cannot be seen, so its ring is on the label; the clear outline is the ring forced colours draw. */
.ef-integrations__chip:has(input:focus-visible){outline:2px solid transparent;box-shadow:var(--focus-ring)}
.ef-integrations__bar[data-inline]{flex-direction:row;flex-wrap:wrap;align-items:flex-end;gap:var(--space-3) var(--space-4)}
.ef-integrations__bar[data-inline]>.ef-field{flex:0 1 20rem}
.ef-integrations__bar[data-inline]>.ef-integrations__chips{flex:1 1 20rem}
.ef-integrations__break{flex-basis:100%;height:0}
.ef-integrations__count{margin:0;font-size:var(--text-sm);color:var(--text-secondary);font-variant-numeric:tabular-nums}
.ef-integrations__sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ef-integrations__group{display:flex;flex-direction:column;gap:var(--space-3);content-visibility:auto;contain-intrinsic-block-size:auto calc(var(--ef-integrations-rows,6) * var(--ef-integrations-row,5.5rem) + 3rem)}
.ef-integrations__heading{margin:0;font-family:var(--font-display);font-size:var(--text-lg);font-weight:var(--weight-semibold);line-height:var(--leading-snug);letter-spacing:var(--tracking-tight);overflow-wrap:anywhere}
.ef-integrations__list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:var(--space-3);margin:0;padding:0;list-style:none}
.ef-integrations__item{display:flex;min-width:0;content-visibility:auto;contain-intrinsic-block-size:auto 4.75rem}
.ef-integrations__item[hidden]{display:none}
/* A group hidden by the filter keeps its rendering state (content-visibility:hidden, no box height), so showing it again
   does not restyle every item in it. The negative margin takes back the gap the empty box would leave. */
.ef-integrations__group[hidden]{display:flex;content-visibility:hidden;contain-intrinsic-block-size:0;block-size:0;margin-block-start:calc(-1 * var(--space-6));overflow:hidden}
.ef-integrations__tile{display:flex;align-items:flex-start;gap:var(--space-3);width:100%;min-width:0;padding:var(--space-3) var(--space-4);border:1px solid var(--border-default);border-radius:var(--radius-md-minus);background:var(--surface-card);color:var(--text-primary);text-decoration:none;transition:border-color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
.ef-integrations__tile[data-edge="dashed"]{border-style:dashed;border-color:var(--border-strong);background:transparent}
@media (hover:hover){a.ef-integrations__tile:hover{border-color:var(--border-hover);background:var(--surface-subtle);color:var(--text-primary)}}
a.ef-integrations__tile:active{background:var(--state-pressed)}
a.ef-integrations__tile:focus-visible{outline:2px solid transparent;box-shadow:var(--focus-ring)}
.ef-integrations__mark{display:inline-flex;align-items:center;justify-content:center;flex:none;width:var(--control-h-md-plus);height:var(--control-h-md-plus);border-radius:var(--radius-sm);background:var(--surface-subtle);color:var(--text-secondary)}
.ef-integrations__mark[data-mark="glyph"]{color:var(--text-primary)}
.ef-integrations__mark img{display:block;width:28px;height:28px;object-fit:contain}
.ef-integrations__text{display:flex;flex-direction:column;align-items:flex-start;gap:var(--space-1);min-width:0;padding-block:var(--space-0-5)}
.ef-integrations__name{font-size:var(--text-md);font-weight:var(--weight-semibold);line-height:var(--leading-snug);overflow-wrap:anywhere}
.ef-integrations__note{font-size:var(--text-sm);line-height:var(--leading-normal);color:var(--text-secondary);overflow-wrap:anywhere}
.ef-integrations__text>.ef-badge{margin-block-start:var(--space-1)}
.ef-integrations__empty{display:flex;flex-direction:column;align-items:center;gap:var(--space-3);padding:var(--space-10) var(--space-6);border:1px dashed var(--border-strong);border-radius:var(--radius-md);text-align:center;color:var(--text-secondary)}
.ef-integrations__empty>[data-slot="icon"]{color:var(--text-muted)}
.ef-integrations__empty p{margin:0;max-width:var(--container-text);overflow-wrap:anywhere}
/* Layout. The root is a size container; from 64rem across, a grid with the columns prop holds its tracks, groups side by side
   (arrange="side") take the span of a group and each item the itemSpan of its group. Narrower, groups stack and items flow. */
.ef-integrations{container-type:inline-size;inline-size:100%}
.ef-integrations__groups{display:flex;flex-direction:column;gap:var(--space-6)}
.ef-integrations__glabel{display:flex;align-items:center;gap:var(--space-2);margin:0;font-size:var(--text-md);font-weight:var(--weight-medium);line-height:var(--leading-snug);color:var(--text-secondary);overflow-wrap:anywhere}
.ef-integrations__glabel>[data-slot="icon"]{flex:none}
@container (min-width:64rem){
  .ef-integrations[data-columns] .ef-integrations__list{grid-template-columns:repeat(var(--ef-ig-span,var(--ef-ig-cols)),minmax(0,1fr))}
  .ef-integrations[data-arrange="side"] .ef-integrations__groups{display:grid;grid-template-columns:repeat(var(--ef-ig-cols),minmax(0,1fr));gap:var(--space-8) var(--space-3);align-items:stretch}
  .ef-integrations[data-arrange="side"] .ef-integrations__group{grid-column:span var(--ef-ig-span,var(--ef-ig-cols))}
  .ef-integrations[data-arrange="side"] .ef-integrations__group[hidden]{display:none}
  .ef-integrations[data-columns] .ef-integrations__item{grid-column:span var(--ef-ig-item,1)}
}
/* Under 64rem a wide item (itemSpan 2 or more) takes two of the flowing tracks, and the whole row under 40rem. */
@container (max-width:63.99rem){.ef-integrations__item[data-item-span]:not([data-item-span="1"]){grid-column:span 2}}
@container (max-width:40rem){.ef-integrations__item[data-item-span]:not([data-item-span="1"]){grid-column:1/-1}}
/* A vertical tile (tile="stack"): the mark on top, then the name, the badge and the note. */
.ef-integrations[data-tile="stack"] .ef-integrations__list{grid-template-columns:repeat(auto-fill,minmax(min(100%,8.5rem),1fr))}
.ef-integrations[data-tile="stack"] .ef-integrations__item{contain-intrinsic-block-size:auto 12rem}
.ef-integrations[data-tile="stack"] .ef-integrations__tile{flex-direction:column;gap:var(--space-3);height:100%;padding:var(--space-4);border-radius:var(--radius-lg)}
.ef-integrations[data-tile="stack"] .ef-integrations__mark{width:var(--control-h-lg);height:var(--control-h-lg);border-radius:var(--radius-full)}
.ef-integrations[data-tile="stack"] .ef-integrations__text{gap:var(--space-2);padding:0}
.ef-integrations[data-tile="stack"] .ef-integrations__text>.ef-badge{margin:0}
/* A list row (tile="list"): the state glyph, the name and its code line, the badge at the end; no box. */
.ef-integrations[data-tile="list"] .ef-integrations__list{grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:var(--space-5) var(--space-6)}
.ef-integrations[data-tile="list"] .ef-integrations__item{contain-intrinsic-block-size:auto 2.75rem}
.ef-integrations[data-tile="list"] .ef-integrations__tile{flex-wrap:wrap;gap:var(--space-1) var(--space-2-5);padding:0;border:0;border-radius:0;background:transparent;color:inherit}
.ef-integrations[data-tile="list"] .ef-integrations__state{display:inline-flex;flex:none;margin-block-start:var(--space-0-5)}
.ef-integrations[data-tile="list"] .ef-integrations__tile[data-state="available"] .ef-integrations__state{color:var(--status-success-text)}
.ef-integrations[data-tile="list"] .ef-integrations__text{flex:1 1 8rem;gap:var(--space-0-5);padding:0}
.ef-integrations[data-tile="list"] .ef-integrations__name{font-size:var(--text-sm)}
.ef-integrations[data-tile="list"] .ef-integrations__tile>.ef-badge{margin-inline-start:auto}
.ef-integrations__code{font-family:var(--font-mono);font-size:var(--text-xs);line-height:var(--leading-normal);color:var(--text-secondary);overflow-wrap:anywhere}
.ef-integrations__item--more .ef-integrations__state{color:inherit}
/* An available item tinted (tint): the success ground and edge, its mark on the card surface. */
.ef-integrations[data-tint] .ef-integrations__tile[data-state="available"]{border-color:var(--status-success-border);background:var(--status-success-bg)}
.ef-integrations[data-tint] .ef-integrations__tile[data-state="available"] .ef-integrations__mark{background:var(--surface-card);box-shadow:inset 0 0 0 1px var(--border-default)}
/* A badge with its glyph (badgeIcons): Coming soon on the sunken ground, Available in the success ink. */
.ef-integrations .ef-integrations__badge-soon{border-color:transparent;background:var(--surface-sunken);color:var(--text-secondary);font-weight:var(--weight-medium)}
.ef-integrations .ef-integrations__badge-on{background:transparent;padding-inline:0}
/* A group as a card (groupStyle="card"): its own surface or tone, its glyph on a disc, its count, a line on what it holds. */
.ef-integrations__group--card{content-visibility:visible;contain-intrinsic-block-size:none;gap:var(--space-5);padding:var(--space-8);border:1px solid var(--border-default);border-radius:var(--radius-xl);background:var(--surface-card);color:var(--text-primary)}
.ef-integrations__ghead{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--space-3)}
.ef-integrations__disc{display:inline-flex;align-items:center;justify-content:center;flex:none;width:var(--control-h-xl);height:var(--control-h-xl);border-radius:var(--radius-full);background:var(--surface-subtle);color:var(--text-secondary)}
.ef-integrations__gtitle{display:flex;flex-direction:column;gap:var(--space-2)}
.ef-integrations__group--card .ef-integrations__heading{font-size:var(--text-xl)}
.ef-integrations__gline{margin:0;font-size:var(--text-sm);line-height:var(--leading-normal);color:var(--text-secondary);overflow-wrap:anywhere}
.ef-integrations__group--card .ef-integrations__list{align-content:start}
.ef-integrations__group[data-tone="cocoa"]{border-color:var(--tone-cocoa-outline);background:var(--tone-cocoa-fill);color:var(--tone-cocoa-on-fill)}
.ef-integrations__group[data-tone="cocoa"] .ef-integrations__disc{background:var(--tone-cocoa-disc);color:var(--tone-cocoa-on-disc)}
.ef-integrations__group[data-tone="cocoa"] :is(.ef-integrations__gline,.ef-integrations__code){color:var(--tone-cocoa-muted)}
.ef-integrations__group[data-tone="cocoa"] .ef-integrations__tile[data-state="available"] .ef-integrations__state{color:inherit}
.ef-integrations__group[data-tone="cocoa"] .ef-badge--soon{border-color:var(--tone-cocoa-edge);color:var(--tone-cocoa-on-fill)}
.ef-integrations__group[data-tone="copper"]{border-color:var(--tone-copper-outline);background:var(--tone-copper-fill);color:var(--tone-copper-on-fill)}
.ef-integrations__group[data-tone="copper"] .ef-integrations__disc{background:var(--tone-copper-disc);color:var(--tone-copper-on-disc)}
.ef-integrations__group[data-tone="copper"] :is(.ef-integrations__gline,.ef-integrations__code){color:var(--tone-copper-muted)}
.ef-integrations__group[data-tone="copper"] .ef-integrations__tile[data-state="available"] .ef-integrations__state{color:inherit}
.ef-integrations__group[data-tone="copper"] .ef-badge--soon{border-color:var(--tone-copper-edge);color:var(--tone-copper-on-fill)}
.ef-integrations__group[data-tone="sand"]{border-color:var(--tone-sand-outline);background:var(--tone-sand-fill);color:var(--tone-sand-on-fill)}
.ef-integrations__group[data-tone="sand"] .ef-integrations__disc{background:var(--tone-sand-disc);color:var(--tone-sand-on-disc)}
.ef-integrations__group[data-tone="sand"] :is(.ef-integrations__gline,.ef-integrations__code){color:var(--tone-sand-muted)}
.ef-integrations__group[data-tone="sand"] .ef-integrations__tile[data-state="available"] .ef-integrations__state{color:inherit}
.ef-integrations__group[data-tone="sand"] .ef-badge--soon{border-color:var(--tone-sand-edge);color:var(--tone-sand-on-fill)}
.ef-integrations__group[data-tone="olive"]{border-color:var(--tone-olive-outline);background:var(--tone-olive-fill);color:var(--tone-olive-on-fill)}
.ef-integrations__group[data-tone="olive"] .ef-integrations__disc{background:var(--tone-olive-disc);color:var(--tone-olive-on-disc)}
.ef-integrations__group[data-tone="olive"] :is(.ef-integrations__gline,.ef-integrations__code){color:var(--tone-olive-muted)}
.ef-integrations__group[data-tone="olive"] .ef-integrations__tile[data-state="available"] .ef-integrations__state{color:inherit}
.ef-integrations__group[data-tone="olive"] .ef-badge--soon{border-color:var(--tone-olive-edge);color:var(--tone-olive-on-fill)}
.ef-integrations[data-columns="1"]{--ef-ig-cols:1}.ef-integrations[data-columns="2"]{--ef-ig-cols:2}.ef-integrations[data-columns="3"]{--ef-ig-cols:3}.ef-integrations[data-columns="4"]{--ef-ig-cols:4}.ef-integrations[data-columns="5"]{--ef-ig-cols:5}.ef-integrations[data-columns="6"]{--ef-ig-cols:6}.ef-integrations[data-columns="7"]{--ef-ig-cols:7}.ef-integrations[data-columns="8"]{--ef-ig-cols:8}.ef-integrations[data-columns="9"]{--ef-ig-cols:9}.ef-integrations[data-columns="10"]{--ef-ig-cols:10}.ef-integrations[data-columns="11"]{--ef-ig-cols:11}.ef-integrations[data-columns="12"]{--ef-ig-cols:12}
.ef-integrations__group[data-span="1"]{--ef-ig-span:1}.ef-integrations__group[data-span="2"]{--ef-ig-span:2}.ef-integrations__group[data-span="3"]{--ef-ig-span:3}.ef-integrations__group[data-span="4"]{--ef-ig-span:4}.ef-integrations__group[data-span="5"]{--ef-ig-span:5}.ef-integrations__group[data-span="6"]{--ef-ig-span:6}.ef-integrations__group[data-span="7"]{--ef-ig-span:7}.ef-integrations__group[data-span="8"]{--ef-ig-span:8}.ef-integrations__group[data-span="9"]{--ef-ig-span:9}.ef-integrations__group[data-span="10"]{--ef-ig-span:10}.ef-integrations__group[data-span="11"]{--ef-ig-span:11}.ef-integrations__group[data-span="12"]{--ef-ig-span:12}
.ef-integrations__item[data-item-span="1"]{--ef-ig-item:1}.ef-integrations__item[data-item-span="2"]{--ef-ig-item:2}.ef-integrations__item[data-item-span="3"]{--ef-ig-item:3}.ef-integrations__item[data-item-span="4"]{--ef-ig-item:4}.ef-integrations__item[data-item-span="5"]{--ef-ig-item:5}.ef-integrations__item[data-item-span="6"]{--ef-ig-item:6}.ef-integrations__item[data-item-span="7"]{--ef-ig-item:7}.ef-integrations__item[data-item-span="8"]{--ef-ig-item:8}.ef-integrations__item[data-item-span="9"]{--ef-ig-item:9}.ef-integrations__item[data-item-span="10"]{--ef-ig-item:10}.ef-integrations__item[data-item-span="11"]{--ef-ig-item:11}.ef-integrations__item[data-item-span="12"]{--ef-ig-item:12}
@media (prefers-reduced-motion:reduce){.ef-integrations__chip,.ef-integrations__tile{transition:none}}
`;

const LABELS = {
  en: {
    search: 'Filter by name',
    groups: 'Group',
    all: 'All',
    shown: 'Showing {shown} of {total}',
    none: 'Nothing matches “{query}”.',
    noneInGroup: 'Nothing in this group matches.',
    reset: 'Show all',
    empty: 'Nothing to show yet.',
    other: 'Other',
    available: 'Available',
    availableNow: 'Available now',
    soon: 'Coming soon',
    'count.one': '{count} available',
    'count.other': '{count} available',
    more: 'And many more',
    placeholder: '',
  },
  id: {
    search: 'Saring menurut nama',
    groups: 'Kelompok',
    all: 'Semua',
    shown: 'Menampilkan {shown} dari {total}',
    none: 'Tidak ada yang cocok dengan “{query}”.',
    noneInGroup: 'Tidak ada yang cocok di kelompok ini.',
    reset: 'Tampilkan semua',
    empty: 'Belum ada yang ditampilkan.',
    other: 'Lainnya',
    available: 'Tersedia',
    availableNow: 'Tersedia sekarang',
    soon: 'Segera hadir',
    'count.other': '{count} tersedia',
    more: 'Dan masih banyak lagi',
    placeholder: '',
  },
};
// The All choice: a value no group id can equal. The radio buttons carry their position, never this value.
const ALL = Symbol('all');
// The two state choices (filter.states): only the available items, or only the Coming soon ones.
const ON = Symbol('available');
const SOON = Symbol('soon');
// How long the count waits after the last keystroke before it is announced, so a screen reader hears one number.
const ANNOUNCE_MS = 500;

// How many items the filter shows or hides in one frame. It starts at FIRST and follows the device: the gap between two
// frames is how long the last batch took to draw, so a slow frame halves the batch and a quick one grows it, between
// FEWEST and MOST. The writes of one batch also stop after BUDGET_MS, whatever the size.
const FIRST = 100;
const FEWEST = 25;
const MOST = 400;
const BUDGET_MS = 8;
const SLOW_FRAME_MS = 33;
const QUICK_FRAME_MS = 20;
const nextFrame = (fn) =>
  typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16);
const cancelFrame = (id) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id));

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
/** Lower case without accents, so "kéys" finds "Keys" and "Résumé" finds "resume". */
function foldText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

/** The number format of the grid's language; a tag the browser does not know falls back to English. */
function numberFormat(lang) {
  try {
    return new Intl.NumberFormat(lang).format;
  } catch {
    return new Intl.NumberFormat('en').format;
  }
}

function Mark({ mark }) {
  if (!mark) return null;
  if (typeof mark === 'object' && typeof mark.src === 'string') {
    return (
      <span className="ef-integrations__mark" data-mark="image">
        <img src={mark.src} alt={mark.alt ?? ''} width={28} height={28} loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span className="ef-integrations__mark" data-mark="glyph" aria-hidden="true">
      <Icon name={mark} size={20} />
    </span>
  );
}

// The badge of a state. `badgeIcons` draws the glyph inside it: Coming soon on the sunken ground, Available in the
// success ink. Without it Coming soon is the outline mark of Badge variant="soon" and Available is the success tint.
function StateBadge({ soon, text, lang, icons }) {
  if (soon) {
    if (!icons) return <Badge variant="soon" lang={lang} />;
    return (
      <Badge variant="soon" lang={lang} className="ef-integrations__badge-soon">
        <Icon name={clockGlyph} size={12} data-icon="inline-start" />
        {text.soon}
      </Badge>
    );
  }
  return (
    <Badge variant="success" className={icons ? 'ef-integrations__badge-on' : undefined}>
      {icons ? <Icon name={checkGlyph} size={12} data-icon="inline-start" /> : null}
      {text.available}
    </Badge>
  );
}

// `data-i` is the item's place in `items`: the filter finds the item's element by it. React never sets `hidden`.
const Tile = React.memo(function Tile({ item, at, lang, look, text, site }) {
  const soon = item.state === 'soon';
  const badge =
    soon || look.states === 'both' ? <StateBadge soon={soon} text={text} lang={lang} icons={look.badgeIcons} /> : null;
  const list = look.tile === 'list';
  const root = {
    className: 'ef-integrations__tile',
    'data-state': soon ? 'soon' : 'available',
    'data-edge': item.edge,
  };
  const content = (
    <>
      {list ? (
        <span className="ef-integrations__state" aria-hidden="true">
          <Icon
            name={item.mark && typeof item.mark !== 'object' ? item.mark : soon ? clockGlyph : circleCheckGlyph}
            size={16}
          />
        </span>
      ) : (
        <Mark mark={item.mark} />
      )}
      <span className="ef-integrations__text">
        <span className="ef-integrations__name">{item.name}</span>
        {item.code ? <code className="ef-integrations__code">{item.code}</code> : null}
        {!list && look.tile === 'stack' ? badge : null}
        {item.note ? <span className="ef-integrations__note">{item.note}</span> : null}
        {!list && look.tile !== 'stack' ? badge : null}
      </span>
      {list ? badge : null}
    </>
  );
  return (
    <li className="ef-integrations__item" data-i={at} data-item-span={look.itemSpan}>
      {item.href ? (
        renderLink(undefined, { ...root, site, external: item.external, href: item.href }, content)
      ) : (
        <div {...root}>{content}</div>
      )}
    </li>
  );
});

// The last row of a group that says more of its kind is on the way: one line, a plus and Coming soon. It is no item:
// the filter shows it with its group and hides it only when the choice is Available.
function MoreRow({ text, lang, look }) {
  return (
    <li className="ef-integrations__item ef-integrations__item--more" data-more="" data-item-span={look.itemSpan}>
      <div className="ef-integrations__tile" data-state="soon">
        {look.tile === 'list' ? (
          <span className="ef-integrations__state" aria-hidden="true">
            <Icon name={plusGlyph} size={16} />
          </span>
        ) : (
          <Mark mark={plusGlyph} />
        )}
        <span className="ef-integrations__text">
          <span className="ef-integrations__name">{text.more}</span>
          {look.tile === 'list' ? null : <StateBadge soon text={text} lang={lang} icons={look.badgeIcons} />}
        </span>
        {look.tile === 'list' ? <StateBadge soon text={text} lang={lang} icons={look.badgeIcons} /> : null}
      </div>
    </li>
  );
}

/** The count badge of a card: how many of its items are available, or Coming soon when none is. */
function CountBadge({ items, indexes, text, lang, icons }) {
  const on = indexes.filter((i) => items[i].state !== 'soon').length;
  if (on === 0) return <StateBadge soon text={text} lang={lang} icons={icons} />;
  let rule = 'other';
  try {
    rule = new Intl.PluralRules(lang).select(on);
  } catch {
    // a tag the browser does not know: the other form
  }
  return (
    <Badge variant="success">
      {fill(text[`count.${rule}`] ?? text['count.other'], { count: numberFormat(lang)(on) })}
    </Badge>
  );
}

// The list is its own memoised part with no filter among its props: typing re-renders the field, the buttons and the
// count, never the items.
const ItemList = React.memo(function ItemList({ items, sections, indexed, lang, uid, label, Heading, look, text }) {
  const site = useLinkSite(lang);
  const tiles = (indexes, itemSpan) =>
    indexes.map((i) => (
      <Tile
        key={items[i].id ?? `${items[i].group ?? ''}\u0000${items[i].name}\u0000${i}`}
        item={items[i]}
        at={i}
        lang={lang}
        look={itemSpan === look.itemSpan ? look : { ...look, itemSpan }}
        text={text}
        site={site}
      />
    ));
  if (!sections) {
    return (
      <ul className="ef-integrations__list" aria-label={label}>
        {tiles(indexed.get(''), look.itemSpan)}
      </ul>
    );
  }
  const card = look.groupStyle === 'card';
  const groups = sections.map((g, n) => {
    const indexes = indexed.get(g.id);
    const id = `${uid}h${n}`;
    const heading =
      look.groupStyle === 'label' ? (
        <Heading className="ef-integrations__glabel" id={id}>
          {g.icon ? <Icon name={g.icon} size={16} /> : null}
          {g.label}
        </Heading>
      ) : (
        <Heading className="ef-integrations__heading" id={id}>
          {g.label}
        </Heading>
      );
    return (
      <section
        className={`ef-integrations__group${card ? ' ef-integrations__group--card' : ''}`}
        key={g.id}
        data-count={indexes.length}
        data-span={g.span}
        data-tone={card ? g.tone : undefined}
      >
        {card ? (
          <div className="ef-integrations__gtitle">
            <div className="ef-integrations__ghead">
              {g.icon ? (
                <span className="ef-integrations__disc" aria-hidden="true">
                  <Icon name={g.icon} size={20} />
                </span>
              ) : (
                <span />
              )}
              {look.groupCount ? (
                <CountBadge items={items} indexes={indexes} text={text} lang={lang} icons={look.badgeIcons} />
              ) : null}
            </div>
            {heading}
            {g.description ? <p className="ef-integrations__gline">{g.description}</p> : null}
          </div>
        ) : (
          heading
        )}
        <ul className="ef-integrations__list" aria-labelledby={id}>
          {tiles(indexes, g.itemSpan ?? look.itemSpan)}
          {g.more ? (
            <MoreRow text={text} lang={lang} look={{ ...look, itemSpan: g.itemSpan ?? look.itemSpan }} />
          ) : null}
        </ul>
      </section>
    );
  });
  return <div className="ef-integrations__groups">{groups}</div>;
});

function groupsOf(items, groups, other) {
  const out = (groups || []).map((g) => ({ ...g, label: g.label ?? g.id }));
  const known = new Set(out.map((g) => g.id));
  for (const item of items) {
    const id = item.group ?? '';
    if (!known.has(id)) {
      known.add(id);
      out.push({ id, label: id || other });
    }
  }
  return out;
}

export const IntegrationGrid = React.forwardRef(function IntegrationGrid(
  {
    items = [],
    groups,
    label,
    filter = true,
    columns,
    arrange = 'stack',
    groupStyle = 'heading',
    tile = 'row',
    itemSpan,
    states = 'soon',
    tint = false,
    badgeIcons = false,
    groupCount = false,
    lang = 'en',
    labels,
    as: Heading = 'h3',
    className,
    ...rest
  },
  ref,
) {
  injectEfCss('ef-css-integration-grid', CSS);
  // One object per language and labels: ItemList is memoized on it, so a new object on every keystroke would draw every
  // tile again.
  const text = React.useMemo(
    () => ({ ...(LABELS[String(lang).split('-')[0].toLowerCase()] || LABELS.en), ...labels }),
    [lang, labels],
  );
  const uid = React.useId();
  const searchRef = React.useRef(null);
  const rootRef = React.useRef(null);
  const radioName = `${uid}g`;
  const [query, setQuery] = React.useState('');
  const [group, setGroup] = React.useState(ALL);
  const bar = filter === true ? { search: true, groups: true, tallies: true, count: true } : filter || null;
  const look = React.useMemo(
    () => ({ tile, itemSpan, states, badgeIcons, groupStyle, groupCount }),
    [tile, itemSpan, states, badgeIcons, groupStyle, groupCount],
  );
  const deferredQuery = React.useDeferredValue(query);
  const deferredGroup = React.useDeferredValue(group);
  const format = React.useMemo(() => numberFormat(lang), [lang]);

  const sections = React.useMemo(() => groupsOf(items, groups, text.other), [items, groups, text.other]);
  const labelOf = React.useMemo(() => new Map(sections.map((g) => [g.id, g.label])), [sections]);
  const folded = React.useMemo(
    () =>
      items.map((item) =>
        foldText([item.name, item.code, item.note, labelOf.get(item.group ?? '')].filter(Boolean).join(' ')),
      ),
    [items, labelOf],
  );

  // One pass over the items per filter: which match the text, and how many in each group.
  const view = React.useMemo(() => {
    const needle = foldText(deferredQuery).trim();
    const inText = folded.map((f) => !needle || f.includes(needle));
    const tally = new Map(sections.map((g) => [g.id, 0]));
    const states = { [ON]: 0, [SOON]: 0 };
    let textCount = 0;
    let stateCount = 0;
    const shown = items.map((item, i) => {
      if (!inText[i]) return false;
      textCount += 1;
      const soon = item.state === 'soon';
      states[soon ? SOON : ON] += 1;
      if ((deferredGroup === ON && soon) || (deferredGroup === SOON && !soon)) return false;
      stateCount += 1;
      const id = item.group ?? '';
      tally.set(id, tally.get(id) + 1);
      return true;
    });
    const count =
      deferredGroup === ALL || deferredGroup === ON || deferredGroup === SOON
        ? stateCount
        : (tally.get(deferredGroup) ?? 0);
    // An "And many more" row shows with its group while nothing is typed and the choice is not Available.
    const more = !needle && deferredGroup !== ON;
    return { shown, tally, states, textCount, count, more };
  }, [items, folded, sections, deferredQuery, deferredGroup]);
  const choices = React.useMemo(
    () => [
      { id: ALL, label: text.all },
      ...(bar?.states
        ? [
            { id: ON, label: text.availableNow },
            { id: SOON, label: text.soon },
          ]
        : []),
      ...(bar?.groups !== false && sections.length > 1 ? sections : []),
    ],
    [bar?.states, bar?.groups, sections, text.all, text.availableNow, text.soon],
  );

  const countText = fill(text.shown, { shown: format(view.count), total: format(items.length) });
  const [announced, setAnnounced] = React.useState('');
  const touched = React.useRef(false);
  React.useEffect(() => {
    if (!touched.current) return undefined;
    const timer = setTimeout(() => setAnnounced(countText), ANNOUNCE_MS);
    return () => clearTimeout(timer);
  }, [countText]);

  // The placeholder height of a group not yet drawn: its rows at the current column count (the tracks are 15rem at
  // least, 12px apart). Written through the CSSOM, so a strict style-src keeps it; read again when the width changes.
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let width = -1;
    const place = () => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const cols = Math.max(1, Math.floor((width + 12) / (15 * rem + 12)));
      root.querySelectorAll('.ef-integrations__group').forEach((section) => {
        section.style.setProperty('--ef-integrations-rows', String(Math.ceil(Number(section.dataset.count) / cols)));
      });
      // The height of one row: the tallest drawn tile of the first row of the first group on screen, plus the gap. Asking
      // a tile for its height draws it even when its item has not been drawn yet.
      cancelFrame(measure);
      measure = nextFrame(() => {
        const section = [...root.querySelectorAll('.ef-integrations__group')].find(
          (s) => !s.hidden && s.getBoundingClientRect().top < window.innerHeight,
        );
        const row = section ? [...section.querySelectorAll('.ef-integrations__item:not([hidden])')].slice(0, cols) : [];
        const tallest = Math.max(0, ...row.map((li) => li.firstElementChild?.offsetHeight ?? 0));
        if (tallest > 0) root.style.setProperty('--ef-integrations-row', `${tallest + 12}px`);
      });
    };
    let measure = 0;
    place();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(place);
    observer.observe(root);
    return () => {
      observer.disconnect();
      cancelFrame(measure);
    };
  }, [items, sections]);

  // The filter, applied to the elements already in the page. Groups first (one attribute each, from the tally), then the
  // items whose state changes, in page order so the top of the list is right first, one batch per frame.
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    root.querySelectorAll('.ef-integrations__group').forEach((section, n) => {
      const g = sections[n];
      const picked = deferredGroup === ALL || deferredGroup === ON || deferredGroup === SOON || deferredGroup === g.id;
      const hide = !picked || (view.tally.get(g.id) === 0 && !(g.more && view.more));
      if (section.hidden !== hide) section.hidden = hide;
    });
    const todo = [];
    for (const li of root.querySelectorAll('.ef-integrations__item')) {
      const hide = li.dataset.i === undefined ? !view.more : !view.shown[Number(li.dataset.i)];
      if (li.hidden !== hide) todo.push(li);
    }
    let at = 0;
    let frame = 0;
    let size = FIRST;
    let last = 0;
    const step = (now) => {
      if (last && now - last > SLOW_FRAME_MS) size = Math.max(FEWEST, size >> 1);
      else if (last && now - last < QUICK_FRAME_MS) size = Math.min(MOST, size + (size >> 1));
      last = now;
      const start = performance.now();
      const end = Math.min(todo.length, at + size);
      for (; at < end && performance.now() - start < BUDGET_MS; at += 1) todo[at].hidden = !todo[at].hidden;
      if (at < todo.length) frame = nextFrame(step);
    };
    step(0);
    return () => cancelFrame(frame);
  }, [view, deferredGroup, sections]);

  // Words typed before the script took over are kept: the field may hold them when hydration ends.
  React.useEffect(() => {
    const typed = searchRef.current?.value;
    if (typed) {
      touched.current = true;
      setQuery(typed);
    }
  }, []);

  const onQuery = (event) => {
    touched.current = true;
    setQuery(event.target.value);
  };
  const onGroup = (event) => {
    touched.current = true;
    setGroup(choices[Number(event.target.value)].id);
  };
  const reset = () => {
    touched.current = true;
    setQuery('');
    setGroup(ALL);
    searchRef.current?.focus();
  };

  const grouped = sections.length > 1 || (sections.length === 1 && sections[0].id !== '');
  const indexed = React.useMemo(() => {
    const byGroup = new Map(sections.map((g) => [g.id, []]));
    items.forEach((item, i) => byGroup.get(item.group ?? '').push(i));
    return byGroup;
  }, [items, sections]);

  if (items.length === 0) {
    return (
      <div
        {...rest}
        ref={ref}
        data-slot="integration-grid"
        className={`ef-integrations${className ? ` ${className}` : ''}`}
      >
        <div className="ef-integrations__empty">
          <Icon name={searchGlyph} size={24} />
          <p>{text.empty}</p>
        </div>
      </div>
    );
  }

  const nothing = view.count === 0 && !(view.more && sections.some((g) => g.more));
  const tallyOf = (id) =>
    id === ALL ? view.textCount : id === ON || id === SOON ? view.states[id] : view.tally.get(id);
  const showChips = choices.length > 1;
  return (
    <div
      {...rest}
      ref={mergeRefs(ref, rootRef)}
      data-slot="integration-grid"
      data-columns={columns}
      data-arrange={grouped && arrange === 'side' ? 'side' : undefined}
      data-tile={tile === 'row' ? undefined : tile}
      data-tint={tint ? '' : undefined}
      className={`ef-integrations${className ? ` ${className}` : ''}`}
    >
      {bar ? (
        <div
          className="ef-integrations__bar"
          role="search"
          aria-label={label}
          data-inline={bar.states ? '' : undefined}
        >
          {bar.search !== false ? (
            <Input
              ref={searchRef}
              className="ef-integrations__input"
              type="search"
              label={text.search}
              placeholder={text.placeholder || undefined}
              iconLeft={searchGlyph}
              value={query}
              onChange={onQuery}
              autoComplete="off"
              spellCheck={false}
            />
          ) : null}
          {showChips ? (
            <fieldset className="ef-integrations__chips" role="radiogroup" aria-labelledby={`${uid}l`}>
              <legend
                className={bar.legend === false ? 'ef-integrations__sr' : 'ef-integrations__legend'}
                id={`${uid}l`}
              >
                {text.groups}
              </legend>
              <div className="ef-integrations__row">
                {choices.map((g, at) => (
                  <React.Fragment key={at}>
                    {bar.states && at === 3 ? <span className="ef-integrations__break" aria-hidden="true" /> : null}
                    <label className="ef-integrations__chip">
                      <input type="radio" name={radioName} value={at} checked={group === g.id} onChange={onGroup} />
                      <Icon name={checkGlyph} size={16} />
                      {g.label}
                      {bar.tallies !== false ? (
                        <span className="ef-integrations__tally">{format(tallyOf(g.id))}</span>
                      ) : null}
                    </label>
                  </React.Fragment>
                ))}
              </div>
            </fieldset>
          ) : null}
          {bar.count !== false ? (
            <p className="ef-integrations__count" aria-hidden="true">
              {countText}
            </p>
          ) : null}
          <p className="ef-integrations__sr" role="status" aria-live="polite">
            {announced}
          </p>
        </div>
      ) : null}
      <ItemList
        items={items}
        sections={grouped ? sections : null}
        indexed={indexed}
        lang={lang}
        uid={uid}
        label={label}
        Heading={Heading}
        look={look}
        text={text}
      />
      {nothing ? (
        <div className="ef-integrations__empty">
          <Icon name={searchGlyph} size={24} />
          <p>{view.textCount === 0 ? fill(text.none, { query: deferredQuery.trim() }) : text.noneInGroup}</p>
          <Button type="button" variant="secondary" onClick={reset}>
            {text.reset}
          </Button>
        </div>
      ) : null}
    </div>
  );
});
