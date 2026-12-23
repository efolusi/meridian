'use client';
import React from 'react';
import { injectEfCss, mergeRefs } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { Badge } from '../display/Badge.jsx';
import { Button } from '../forms/Button.jsx';
import { Input } from '../forms/Input.jsx';
import { checkGlyph, searchGlyph } from '../runtime/glyphs.jsx';

// The full scope of a product: every tool or integration it works with, each with its mark, its name and its state.
// The server renders every item, so a page without JavaScript is the whole list; the filter bar needs a script, so it is
// hidden where scripting is off. Filtering sets `hidden` on items that are already in the page: nothing mounts or
// unmounts while typing, and the filtered render is deferred (useDeferredValue), so React yields to the keyboard.
// Each group and each item skips its own style, layout and paint while it is off screen (content-visibility:auto), so
// showing thousands of items again works only on the ones in view. An item's placeholder height is near a tile with a
// note; a group's comes from its rows (--ef-integrations-rows, set from its item count and the column count), and each
// is replaced by the real size once drawn.
// A Coming soon item says so in words (Badge variant="soon") and takes a dashed edge; it is never faded.
const CSS = `
.ef-integrations{display:flex;flex-direction:column;gap:var(--space-6);color:var(--text-primary)}
.ef-integrations__bar{display:flex;flex-direction:column;gap:var(--space-4)}
@media (scripting:none){.ef-integrations__bar{display:none}}
.ef-integrations__bar>.ef-field{max-width:28rem}
.ef-integrations__chips{min-width:0;margin:0;padding:0;border:0}
.ef-integrations__legend{margin-block-end:var(--space-2);padding:0;font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-integrations__row{display:flex;flex-wrap:wrap;gap:var(--space-2)}
.ef-integrations__chip{position:relative;display:inline-flex;align-items:center;gap:var(--space-1-5);min-height:var(--control-h-md-plus);padding-inline:var(--space-3);border:1px solid var(--border-strong);border-radius:var(--radius-full);background:var(--surface-card);color:var(--text-primary);max-width:100%;font-size:var(--text-sm);font-weight:var(--weight-medium);text-align:start;overflow-wrap:anywhere;cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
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
.ef-integrations__count{margin:0;font-size:var(--text-sm);color:var(--text-secondary);font-variant-numeric:tabular-nums}
.ef-integrations__sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ef-integrations__group{display:flex;flex-direction:column;gap:var(--space-3);content-visibility:auto;contain-intrinsic-block-size:auto calc(var(--ef-integrations-rows,6) * 5.5rem + 3rem)}
.ef-integrations__heading{margin:0;font-family:var(--font-display);font-size:var(--text-lg);font-weight:var(--weight-semibold);line-height:var(--leading-snug);letter-spacing:var(--tracking-tight)}
.ef-integrations__list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:var(--space-3);margin:0;padding:0;list-style:none}
.ef-integrations__item{display:flex;min-width:0;content-visibility:auto;contain-intrinsic-block-size:auto 4.75rem}
.ef-integrations__item[hidden],.ef-integrations__group[hidden]{display:none}
.ef-integrations__tile{display:flex;align-items:flex-start;gap:var(--space-3);width:100%;min-width:0;padding:var(--space-3) var(--space-4);border:1px solid var(--border-default);border-radius:var(--radius-md-minus);background:var(--surface-card);color:var(--text-primary);text-decoration:none;transition:border-color var(--dur-fast) var(--ease-enter),background-color var(--dur-fast) var(--ease-enter)}
.ef-integrations__tile[data-state="soon"]{border-style:dashed;border-color:var(--border-strong);background:transparent}
@media (hover:hover){a.ef-integrations__tile:hover{border-color:var(--border-hover);background:var(--surface-subtle);color:var(--text-primary)}}
a.ef-integrations__tile:active{background:var(--state-pressed)}
a.ef-integrations__tile:focus-visible{outline:2px solid transparent;box-shadow:var(--focus-ring)}
.ef-integrations__mark{display:inline-flex;align-items:center;justify-content:center;flex:none;width:var(--control-h-md-plus);height:var(--control-h-md-plus);border-radius:var(--radius-sm);background:var(--surface-subtle);color:var(--text-secondary)}
.ef-integrations__mark[data-mark="glyph"]{background:var(--accent-subtle);color:var(--accent-subtle-fg)}
.ef-integrations__mark img{display:block;width:28px;height:28px;object-fit:contain}
.ef-integrations__text{display:flex;flex-direction:column;align-items:flex-start;gap:var(--space-1);min-width:0;padding-block:var(--space-0-5)}
.ef-integrations__name{font-size:var(--text-md);font-weight:var(--weight-semibold);line-height:var(--leading-snug);overflow-wrap:anywhere}
.ef-integrations__note{font-size:var(--text-sm);line-height:var(--leading-normal);color:var(--text-secondary);overflow-wrap:anywhere}
.ef-integrations__text>.ef-badge{margin-block-start:var(--space-1)}
.ef-integrations__empty{display:flex;flex-direction:column;align-items:center;gap:var(--space-3);padding:var(--space-10) var(--space-6);border:1px dashed var(--border-strong);border-radius:var(--radius-md);text-align:center;color:var(--text-secondary)}
.ef-integrations__empty>[data-slot="icon"]{color:var(--text-muted)}
.ef-integrations__empty p{margin:0;max-width:var(--container-text);overflow-wrap:anywhere}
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
  },
};
// The All choice: a value no group id can equal. The radio buttons carry their position, never this value.
const ALL = Symbol('all');
// How long the count waits after the last keystroke before it is announced, so a screen reader hears one number.
const ANNOUNCE_MS = 500;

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

// A filter changes only `hidden` on the item; its body is memoised apart, so React updates one attribute per item and
// never re-renders the mark, the words or the badge.
const Tile = React.memo(function Tile({ item, hidden, lang }) {
  return (
    <li className="ef-integrations__item" hidden={hidden || undefined}>
      <TileBody item={item} lang={lang} />
    </li>
  );
});

const TileBody = React.memo(function TileBody({ item, lang }) {
  const soon = item.state === 'soon';
  const Root = item.href ? 'a' : 'div';
  return (
    <Root className="ef-integrations__tile" href={item.href} data-state={soon ? 'soon' : 'available'}>
      <Mark mark={item.mark} />
      <span className="ef-integrations__text">
        <span className="ef-integrations__name">{item.name}</span>
        {item.note ? <span className="ef-integrations__note">{item.note}</span> : null}
        {soon ? <Badge variant="soon" lang={lang} /> : null}
      </span>
    </Root>
  );
});

// The list is its own memoised part: a keystroke re-renders the grid at once (the field and the buttons), while the list
// keeps the same props until the deferred filter result changes, so React skips its thousands of items in that render.
const ItemList = React.memo(function ItemList({ items, sections, indexed, shown, group, lang, uid, label, Heading }) {
  const tiles = (indexes) =>
    indexes.map((i) => (
      <Tile
        key={items[i].id ?? `${items[i].group ?? ''}\u0000${items[i].name}\u0000${i}`}
        item={items[i]}
        hidden={!shown[i]}
        lang={lang}
      />
    ));
  if (!sections) {
    return (
      <ul className="ef-integrations__list" aria-label={label}>
        {tiles(indexed.get(''))}
      </ul>
    );
  }
  return sections.map((g, n) => {
    const indexes = indexed.get(g.id);
    const hidden = (group !== ALL && group !== g.id) || !indexes.some((i) => shown[i]);
    return (
      <section className="ef-integrations__group" key={g.id} hidden={hidden || undefined} data-count={indexes.length}>
        <Heading className="ef-integrations__heading" id={`${uid}h${n}`}>
          {g.label}
        </Heading>
        <ul className="ef-integrations__list" aria-labelledby={`${uid}h${n}`}>
          {tiles(indexes)}
        </ul>
      </section>
    );
  });
});

function groupsOf(items, groups, other) {
  const out = (groups || []).map((g) => ({ id: g.id, label: g.label ?? g.id }));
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
  { items = [], groups, label, filter = true, lang = 'en', labels, as: Heading = 'h3', className, ...rest },
  ref,
) {
  injectEfCss('ef-css-integration-grid', CSS);
  const text = { ...(LABELS[String(lang).split('-')[0].toLowerCase()] || LABELS.en), ...labels };
  const uid = React.useId();
  const searchRef = React.useRef(null);
  const rootRef = React.useRef(null);
  const radioName = `${uid}g`;
  const [query, setQuery] = React.useState('');
  const [group, setGroup] = React.useState(ALL);
  const deferredQuery = React.useDeferredValue(query);
  const deferredGroup = React.useDeferredValue(group);
  const format = React.useMemo(() => numberFormat(lang), [lang]);

  const sections = React.useMemo(() => groupsOf(items, groups, text.other), [items, groups, text.other]);
  const labelOf = React.useMemo(() => new Map(sections.map((g) => [g.id, g.label])), [sections]);
  const folded = React.useMemo(
    () =>
      items.map((item) => foldText([item.name, item.note, labelOf.get(item.group ?? '')].filter(Boolean).join(' '))),
    [items, labelOf],
  );

  // One pass over the items per filter: which match the text (an item's own `hidden`), and how many in each group. The
  // group choice hides whole sections, so picking a group writes to a few sections, never to thousands of items.
  const view = React.useMemo(() => {
    const needle = foldText(deferredQuery).trim();
    const inText = folded.map((f) => !needle || f.includes(needle));
    const tally = new Map(sections.map((g) => [g.id, 0]));
    let textCount = 0;
    items.forEach((item, i) => {
      if (!inText[i]) return;
      textCount += 1;
      const id = item.group ?? '';
      tally.set(id, tally.get(id) + 1);
    });
    const count = deferredGroup === ALL ? textCount : (tally.get(deferredGroup) ?? 0);
    return { shown: inText, tally, textCount, count };
  }, [items, folded, sections, deferredQuery, deferredGroup]);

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
    };
    place();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(place);
    observer.observe(root);
    return () => observer.disconnect();
  }, [items, sections]);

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
    const at = Number(event.target.value);
    setGroup(at === 0 ? ALL : sections[at - 1].id);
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

  const nothing = view.count === 0;
  return (
    <div
      {...rest}
      ref={mergeRefs(ref, rootRef)}
      data-slot="integration-grid"
      className={`ef-integrations${className ? ` ${className}` : ''}`}
    >
      {filter ? (
        <div className="ef-integrations__bar" role="search" aria-label={label}>
          <Input
            ref={searchRef}
            className="ef-integrations__input"
            type="search"
            label={text.search}
            iconLeft={searchGlyph}
            value={query}
            onChange={onQuery}
            autoComplete="off"
            spellCheck={false}
          />
          {grouped && sections.length > 1 ? (
            <fieldset className="ef-integrations__chips" role="radiogroup" aria-labelledby={`${uid}l`}>
              <legend className="ef-integrations__legend" id={`${uid}l`}>
                {text.groups}
              </legend>
              <div className="ef-integrations__row">
                {[{ id: ALL, label: text.all }, ...sections].map((g, at) => (
                  <label className="ef-integrations__chip" key={at}>
                    <input type="radio" name={radioName} value={at} checked={group === g.id} onChange={onGroup} />
                    <Icon name={checkGlyph} size={16} />
                    {g.label}
                    <span className="ef-integrations__tally">
                      {format(g.id === ALL ? view.textCount : view.tally.get(g.id))}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <p className="ef-integrations__count" aria-hidden="true">
            {countText}
          </p>
          <p className="ef-integrations__sr" role="status" aria-live="polite">
            {announced}
          </p>
        </div>
      ) : null}
      <ItemList
        items={items}
        sections={grouped ? sections : null}
        indexed={indexed}
        shown={view.shown}
        group={deferredGroup}
        lang={lang}
        uid={uid}
        label={label}
        Heading={Heading}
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
