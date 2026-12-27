'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { Badge } from '../display/Badge.jsx';
import { checkGlyph, clockGlyph, minusGlyph } from '../runtime/glyphs.jsx';

// Plans or editions across, features down, in grouped rows: a real table (caption, column and row headers with scope),
// so a screen reader reads each cell with its plan and its feature. Every cell says its meaning in words: the included
// and not-included marks are icons beside hidden words, Coming soon is the soon Badge, a value is its text.
// Wide: the table scrolls in its own box, with the header row and the first column held in place.
// Narrow (the box under 40rem): one plan at a time, chosen with radio buttons; the other columns are hidden by CSS
// through the checked radio (:has), so the switch works before and without JavaScript. Up to MAX_SWITCH plans get the
// switch; more plans scroll sideways instead, with the first column held.
// The CSS is read as text by the npm build (one stylesheet per component), so the eight narrow rules are written out.
const MAX_SWITCH = 8;
const CSS = `
/* A size container takes no width from its content, so it sets its own: in a centred flex row it would be 0 px. */
.ef-matrix{container:ef-matrix / inline-size;inline-size:100%;display:flex;flex-direction:column;gap:var(--space-4);min-width:0;color:var(--text-primary)}
.ef-matrix__sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ef-matrix__switch{display:none;min-width:0;margin:0;padding:0;border:0}
.ef-matrix__legend{margin-block-end:var(--space-2);padding:0;font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-primary)}
.ef-matrix__chips{display:flex;flex-wrap:wrap;gap:var(--space-2)}
.ef-matrix__chip{position:relative;display:inline-flex;align-items:center;gap:var(--space-1-5);min-height:var(--control-h-md-plus);padding:var(--space-1-5) var(--space-3);border:1px solid var(--border-strong);border-radius:var(--radius-lg);background:var(--surface-card);color:var(--text-primary);max-width:100%;font-size:var(--text-sm);font-weight:var(--weight-medium);text-align:start;overflow-wrap:anywhere;cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
@media (pointer:coarse){.ef-matrix__chip{min-height:var(--tap-min)}}
/* The radio lies over its whole label, unseen: a click anywhere on the button reaches it, and the label draws its states. */
.ef-matrix__chip input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit}
.ef-matrix__chip>[data-slot="icon"]{display:none;flex:none}
@media (hover:hover){.ef-matrix__chip:hover{border-color:var(--border-hover);background:var(--surface-subtle)}}
.ef-matrix__chip:active{background:var(--state-pressed)}
.ef-matrix__chip:has(input:checked){border-color:var(--accent-subtle-border);background:var(--accent-subtle);color:var(--accent-subtle-fg)}
.ef-matrix__chip:has(input:checked)>[data-slot="icon"]{display:inline-flex}
@media (forced-colors:active){.ef-matrix__chip:has(input:checked){border-color:Highlight;outline:2px solid Highlight}}
/* The focused radio cannot be seen, so its ring is on the label; the clear outline is the ring forced colours draw. */
.ef-matrix__chip:has(input:focus-visible){outline:2px solid transparent;box-shadow:var(--focus-ring)}
/* Relative: the hidden words in cells are absolutely placed, and the box must hold them or they widen the page. */
.ef-matrix__scroll{position:relative;max-width:100%;max-height:var(--ef-feature-matrix-height,80vh);overflow:auto;border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--surface-card)}
.ef-matrix__scroll:focus-visible{outline:2px solid var(--focus-ring-color);outline-offset:-2px}
.ef-matrix__table{width:100%;border-collapse:separate;border-spacing:0;font-size:var(--text-md);line-height:var(--leading-snug)}
.ef-matrix__table th,.ef-matrix__table td{padding:var(--space-3) var(--space-4);border-block-end:1px solid var(--border-default);background:var(--surface-card);text-align:center;vertical-align:middle}
.ef-matrix__table thead th{position:sticky;inset-block-start:0;z-index:2;min-width:8rem;border-block-end-color:var(--border-strong);font-family:var(--font-display);font-weight:var(--weight-semibold);vertical-align:bottom}
.ef-matrix__table thead th:first-child{inset-inline-start:0;z-index:3;text-align:start}
.ef-matrix__table th[scope="row"]{position:sticky;inset-inline-start:0;z-index:1;min-width:10rem;max-width:18rem;border-inline-end:1px solid var(--border-default);background:var(--surface-card);font-weight:var(--weight-medium);text-align:start}
.ef-matrix__table thead th:first-child{border-inline-end:1px solid var(--border-default)}
.ef-matrix__table th[scope="rowgroup"]{padding-block:var(--space-2);background:var(--surface-subtle);font-size:var(--text-sm);font-weight:var(--weight-semibold);text-align:start}
.ef-matrix__group{position:sticky;inset-inline-start:var(--space-4)}
.ef-matrix__table tbody:last-child tr:last-child>*{border-block-end:0}
/* On a tinted ground (a group row, a hovered row) the divider keeps at least the plain divider's contrast. */
.ef-matrix__table th[scope="rowgroup"]{border-block-end-color:var(--border-strong)}
@media (hover:hover){.ef-matrix__table tbody tr:hover>:is(th[scope="row"],td){background:var(--surface-subtle);border-block-end-color:var(--border-strong)}}
.ef-matrix__name{display:block;overflow-wrap:anywhere}
.ef-matrix__note{display:block;margin-block-start:var(--space-0-5);font-family:var(--font-sans);font-size:var(--text-sm);font-weight:var(--weight-regular);color:var(--text-secondary);overflow-wrap:anywhere}
.ef-matrix__mark{display:inline-flex;vertical-align:middle}
.ef-matrix__table td[data-value="yes"] .ef-matrix__mark{color:var(--status-success-text)}
.ef-matrix__table td[data-value="no"] .ef-matrix__mark{color:var(--text-muted)}
.ef-matrix__table td[data-value="text"]{font-weight:var(--weight-medium);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.ef-matrix__empty{margin:0;padding:var(--space-8) var(--space-6);border:1px dashed var(--border-strong);border-radius:var(--radius-md);text-align:center;color:var(--text-secondary)}
/* Plan groups: a header row over the plan columns. It does not stick (the plan names do), and the narrow one-plan view
   hides it: the shown plan's column carries its own name. An available group or plan is told by the success ink and,
   on the group, an edge under it. */
.ef-matrix__table .ef-matrix__groups>*{position:static;padding-block:var(--space-2);border-block-end-color:var(--border-default);font-family:var(--font-sans);font-size:var(--text-sm);font-weight:var(--weight-medium);color:var(--text-secondary)}
.ef-matrix__table .ef-matrix__groups>:first-child{position:sticky;inset-inline-start:0;z-index:3;border-inline-end:1px solid var(--border-default)}
.ef-matrix__table .ef-matrix__groups th[data-state="available"]{color:var(--status-success-text);box-shadow:inset 0 -2px 0 var(--status-success-text)}
.ef-matrix__table thead th[data-state="available"] .ef-matrix__name{color:var(--status-success-text)}
.ef-matrix:has(.ef-matrix__switch) .ef-matrix__groups{display:none}
/* size="compact": columns sized to their words, so eleven plans fit 75rem; a Coming soon cell is a clock. */
.ef-matrix[data-size="compact"] .ef-matrix__table{font-size:var(--text-sm)}
.ef-matrix[data-size="compact"] .ef-matrix__table :is(th,td){padding:var(--space-2-5) var(--space-2)}
.ef-matrix[data-size="compact"] .ef-matrix__table thead th{min-width:4.5rem;font-family:var(--font-sans);font-size:var(--text-sm)}
.ef-matrix[data-size="compact"] .ef-matrix__table th[scope="row"]{min-width:8rem;max-width:12rem;padding-inline:var(--space-4)}
.ef-matrix[data-size="compact"] .ef-matrix__note{font-size:var(--text-xs)}
.ef-matrix[data-size="compact"] .ef-matrix__table td[data-value="soon"] .ef-matrix__mark{color:var(--text-secondary)}
@media (prefers-reduced-motion:reduce){.ef-matrix__chip{transition:none}}
@container ef-matrix (max-width:40rem){
.ef-matrix__switch{display:block}
.ef-matrix__scroll{max-height:none}
/* One plan beside the first column only when the switch is there; with more than eight plans the table keeps its
   column widths and scrolls sideways. */
.ef-matrix:has(.ef-matrix__switch) .ef-matrix__table thead th{min-width:0}
.ef-matrix:has(.ef-matrix__switch) .ef-matrix__table th[scope="row"]{min-width:0;max-width:none;inline-size:55%}
.ef-matrix:has(.ef-matrix__switch input[value="0"]:checked) .ef-matrix__table [data-plan]:not([data-plan="0"]){display:none}
.ef-matrix:has(.ef-matrix__switch input[value="1"]:checked) .ef-matrix__table [data-plan]:not([data-plan="1"]){display:none}
.ef-matrix:has(.ef-matrix__switch input[value="2"]:checked) .ef-matrix__table [data-plan]:not([data-plan="2"]){display:none}
.ef-matrix:has(.ef-matrix__switch input[value="3"]:checked) .ef-matrix__table [data-plan]:not([data-plan="3"]){display:none}
.ef-matrix:has(.ef-matrix__switch input[value="4"]:checked) .ef-matrix__table [data-plan]:not([data-plan="4"]){display:none}
.ef-matrix:has(.ef-matrix__switch input[value="5"]:checked) .ef-matrix__table [data-plan]:not([data-plan="5"]){display:none}
.ef-matrix:has(.ef-matrix__switch input[value="6"]:checked) .ef-matrix__table [data-plan]:not([data-plan="6"]){display:none}
.ef-matrix:has(.ef-matrix__switch input[value="7"]:checked) .ef-matrix__table [data-plan]:not([data-plan="7"]){display:none}
}
`;

const LABELS = {
  en: {
    feature: 'Feature',
    plan: 'Show plan',
    yes: 'Included',
    no: 'Not included',
    soon: 'Coming soon',
    empty: 'Nothing to compare yet.',
  },
  id: {
    feature: 'Fitur',
    plan: 'Tampilkan paket',
    yes: 'Termasuk',
    no: 'Tidak termasuk',
    soon: 'Segera hadir',
    empty: 'Belum ada yang dibandingkan.',
  },
};

function sectionsOf(features, groups) {
  const out = [];
  if (features.some((f) => f.group == null)) out.push({ id: null, label: null });
  for (const g of groups || []) out.push({ id: g.id, label: g.label ?? g.id });
  const known = new Set(out.map((g) => g.id));
  for (const f of features) {
    if (f.group != null && !known.has(f.group)) {
      known.add(f.group);
      out.push({ id: f.group, label: f.group });
    }
  }
  return out
    .map((g) => ({ ...g, rows: features.filter((f) => (f.group ?? null) === g.id) }))
    .filter((g) => g.rows.length > 0);
}

function Cell({ value, plan, text, lang, compact }) {
  if (value === true || value === false || value == null) {
    const yes = value === true;
    return (
      <td data-plan={plan} data-value={yes ? 'yes' : 'no'}>
        <span className="ef-matrix__mark">
          <Icon name={yes ? checkGlyph : minusGlyph} size={20} />
        </span>
        <span className="ef-matrix__sr">{yes ? text.yes : text.no}</span>
      </td>
    );
  }
  if (value === 'soon' && compact) {
    // A compact column is too narrow for the words: a clock says Coming soon, the words stay for screen readers.
    return (
      <td data-plan={plan} data-value="soon">
        <span className="ef-matrix__mark">
          <Icon name={clockGlyph} size={20} />
        </span>
        <span className="ef-matrix__sr">{text.soon}</span>
      </td>
    );
  }
  if (value === 'soon') {
    return (
      <td data-plan={plan} data-value="soon">
        <Badge variant="soon" lang={lang} />
      </td>
    );
  }
  return (
    <td data-plan={plan} data-value="text">
      {value}
    </td>
  );
}

export const FeatureMatrix = React.forwardRef(function FeatureMatrix(
  {
    plans = [],
    features = [],
    groups,
    planGroups,
    label,
    size = 'default',
    lang = 'en',
    labels,
    defaultPlan,
    className,
    ...rest
  },
  ref,
) {
  injectEfCss('ef-css-feature-matrix', CSS);
  const text = { ...(LABELS[String(lang).split('-')[0].toLowerCase()] || LABELS.en), ...labels };
  const uid = React.useId();
  const radioName = `${uid}p`;
  const scrollRef = React.useRef(null);
  const [scrolls, setScrolls] = React.useState(false);
  const sections = React.useMemo(() => sectionsOf(features, groups), [features, groups]);
  // Plan groups: each run of neighbouring plans with the same group is one header cell over them (scope="colgroup").
  const runs = React.useMemo(() => {
    if (!planGroups?.length) return null;
    const byId = new Map(planGroups.map((g) => [g.id, g]));
    const out = [];
    for (const p of plans) {
      const last = out[out.length - 1];
      if (last && last.id === (p.group ?? null)) last.span += 1;
      else {
        const g = byId.get(p.group);
        out.push({ id: p.group ?? null, label: g ? (g.label ?? g.id) : null, state: g?.state, span: 1 });
      }
    }
    return out;
  }, [plans, planGroups]);

  // The box takes keyboard focus only when it scrolls, so a keyboard can move it; a box that fits is no tab stop.
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, []);

  const root = `ef-matrix${className ? ` ${className}` : ''}`;
  if (plans.length === 0 || features.length === 0) {
    return (
      <div
        {...rest}
        ref={ref}
        data-slot="feature-matrix"
        data-size={size === 'compact' ? 'compact' : undefined}
        className={root}
      >
        <p className="ef-matrix__empty">{text.empty}</p>
      </div>
    );
  }

  const first = Math.max(
    0,
    plans.findIndex((p) => p.id === defaultPlan),
  );
  const switchable = plans.length > 1 && plans.length <= MAX_SWITCH;
  return (
    <div
      {...rest}
      ref={ref}
      data-slot="feature-matrix"
      data-size={size === 'compact' ? 'compact' : undefined}
      className={root}
    >
      {switchable ? (
        <fieldset className="ef-matrix__switch" role="radiogroup" aria-labelledby={`${uid}l`}>
          <legend className="ef-matrix__legend" id={`${uid}l`}>
            {text.plan}
          </legend>
          <div className="ef-matrix__chips">
            {plans.map((p, i) => (
              <label className="ef-matrix__chip" key={p.id ?? i}>
                <input type="radio" name={radioName} value={i} defaultChecked={i === first} />
                <Icon name={checkGlyph} size={16} />
                {p.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div
        ref={scrollRef}
        className="ef-matrix__scroll"
        {...(scrolls ? { tabIndex: 0, role: 'group', 'aria-label': label } : null)}
      >
        <table className="ef-matrix__table">
          <caption className="ef-matrix__sr">{label}</caption>
          {runs ? (
            <colgroup>
              <col />
            </colgroup>
          ) : null}
          {runs ? runs.map((r, n) => <colgroup key={n} span={r.span} />) : null}
          <thead>
            {runs ? (
              <tr className="ef-matrix__groups">
                <td />
                {runs.map((r, n) =>
                  r.label != null ? (
                    <th key={n} scope="colgroup" colSpan={r.span} data-state={r.state}>
                      {r.label}
                    </th>
                  ) : (
                    <td key={n} colSpan={r.span} />
                  ),
                )}
              </tr>
            ) : null}
            <tr>
              <th scope="col">
                <span className="ef-matrix__sr">{text.feature}</span>
              </th>
              {plans.map((p, i) => (
                <th scope="col" key={p.id ?? i} data-plan={i} data-state={p.state}>
                  <span className="ef-matrix__name">{p.name}</span>
                  {p.note ? <span className="ef-matrix__note">{p.note}</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          {sections.map((g) => (
            <tbody key={g.id ?? '\u0000'}>
              {g.label != null ? (
                <tr>
                  <th scope="rowgroup" colSpan={plans.length + 1}>
                    <span className="ef-matrix__group">{g.label}</span>
                  </th>
                </tr>
              ) : null}
              {g.rows.map((f, r) => (
                <tr key={f.id ?? `${f.name}\u0000${r}`}>
                  <th scope="row">
                    <span className="ef-matrix__name">{f.name}</span>
                    {f.note ? <span className="ef-matrix__note">{f.note}</span> : null}
                  </th>
                  {plans.map((p, i) => (
                    <Cell
                      key={p.id ?? i}
                      value={f.values?.[p.id]}
                      plan={i}
                      text={text}
                      lang={lang}
                      compact={size === 'compact'}
                    />
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
});
