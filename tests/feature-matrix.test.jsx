import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { FeatureMatrix } from '../components/marketing/FeatureMatrix.jsx';
import { rulesOf } from './helpers/component-css.mjs';

// Plans across, features down, in grouped rows: a real table whose every cell says its meaning in words.
const PLANS = [
  { id: 'free', name: 'Free', note: 'For one person' },
  { id: 'team', name: 'Team' },
  { id: 'company', name: 'Company' },
];
const GROUPS = [
  { id: 'access', label: 'Access' },
  { id: 'audit', label: 'Audit' },
];
const FEATURES = [
  { name: 'Servers', group: 'access', values: { free: '3', team: '50', company: 'No limit' } },
  {
    name: 'Single sign-on',
    note: 'SAML and OIDC',
    group: 'access',
    values: { free: false, team: true, company: true },
  },
  { name: 'Audit log', group: 'audit', values: { free: false, team: true, company: true } },
  { name: 'Log export', group: 'audit', values: { free: false, team: 'soon', company: 'soon' } },
];
const cssOf = () => {
  const src = readFileSync('components/marketing/FeatureMatrix.jsx', 'utf8');
  return src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
};
const setup = (props = {}) =>
  render(<FeatureMatrix label="Compare plans" plans={PLANS} groups={GROUPS} features={FEATURES} {...props} />);

describe('FeatureMatrix as a table', () => {
  it('is one table named by its caption, with a header cell per plan and a row header per feature', () => {
    setup();
    const table = screen.getByRole('table', { name: 'Compare plans' });
    const cols = within(table).getAllByRole('columnheader');
    expect(cols.map((c) => c.getAttribute('scope'))).toEqual(['col', 'col', 'col', 'col']);
    expect(cols.slice(1).map((c) => c.textContent)).toEqual(['FreeFor one person', 'Team', 'Company']);
    expect(cols[0].textContent).toBe('Feature');
    const rows = within(table).getAllByRole('rowheader');
    expect(rows.map((r) => r.getAttribute('scope'))).toEqual(['rowgroup', 'row', 'row', 'rowgroup', 'row', 'row']);
    expect(rows.map((r) => r.textContent)).toEqual([
      'Access',
      'Servers',
      'Single sign-onSAML and OIDC',
      'Audit',
      'Audit log',
      'Log export',
    ]);
  });

  it('puts each group in its own tbody, its heading spanning the row', () => {
    const { container } = setup();
    const bodies = container.querySelectorAll('tbody');
    expect(bodies).toHaveLength(2);
    expect(bodies[0].querySelector('th[scope="rowgroup"]').getAttribute('colspan')).toBe('4');
  });

  it('says what each cell means in words: Included, Not included, Coming soon, or the value', () => {
    setup();
    const row = (name) => screen.getByRole('rowheader', { name: new RegExp(`^${name}`) }).closest('tr');
    const cells = (name) =>
      within(row(name))
        .getAllByRole('cell')
        .map((c) => c.textContent);
    expect(cells('Servers')).toEqual(['3', '50', 'No limit']);
    expect(cells('Single sign-on')).toEqual(['Not included', 'Included', 'Included']);
    expect(cells('Log export')).toEqual(['Not included', 'Coming soon', 'Coming soon']);
  });

  it('draws the included and not-included marks as icons hidden from assistive tech, beside the words', () => {
    setup();
    const sso = screen.getByRole('rowheader', { name: /^Single sign-on/ }).closest('tr');
    const [no, yes] = within(sso).getAllByRole('cell');
    for (const cell of [no, yes]) {
      const icon = cell.querySelector('[data-slot="icon"]');
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(cell.querySelector('.ef-matrix__sr').textContent).toMatch(/Included|Not included/);
    }
    expect(no.dataset.value).toBe('no');
    expect(yes.dataset.value).toBe('yes');
  });

  it('speaks Indonesian when lang is id', () => {
    setup({ lang: 'id', label: 'Bandingkan paket' });
    expect(screen.getAllByRole('columnheader')[0].textContent).toBe('Fitur');
    const exportRow = screen.getByRole('rowheader', { name: /^Log export/ }).closest('tr');
    expect(
      within(exportRow)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['Tidak termasuk', 'Segera hadir', 'Segera hadir']);
    expect(screen.getByRole('radiogroup', { name: 'Tampilkan paket' })).toBeTruthy();
  });

  it('a feature missing a value for a plan says Not included, and features without a group come first, unheaded', () => {
    const { container } = render(
      <FeatureMatrix
        label="Plans"
        plans={PLANS}
        features={[{ name: 'Seats', values: { free: '1' } }, ...FEATURES]}
        groups={GROUPS}
      />,
    );
    const first = container.querySelector('tbody');
    expect(first.querySelector('th[scope="rowgroup"]')).toBeNull();
    expect([...first.querySelectorAll('td')].map((c) => c.textContent)).toEqual(['1', 'Not included', 'Not included']);
  });

  it('renders every cell on the server, with the first plan chosen for the phone switch', () => {
    const html = renderToString(
      <FeatureMatrix label="Compare plans" plans={PLANS} groups={GROUPS} features={FEATURES} />,
    );
    expect(html.match(/<td/g)).toHaveLength(12);
    const radios = html.match(/<input[^>]*type="radio"[^>]*>/g);
    expect(radios.map((tag) => /\schecked=""/.test(tag))).toEqual([true, false, false]);
    expect(radios.map((tag) => tag.match(/value="(\d)"/)[1])).toEqual(['0', '1', '2']);
  });
});

describe('FeatureMatrix plan switch', () => {
  it('is a labelled group of radio buttons, one per plan, the first chosen; defaultPlan picks another', () => {
    const { unmount } = setup();
    const radios = within(screen.getByRole('radiogroup', { name: 'Show plan' })).getAllByRole('radio');
    expect(radios.map((r) => r.closest('label').textContent)).toEqual(['Free', 'Team', 'Company']);
    expect(radios.map((r) => r.checked)).toEqual([true, false, false]);
    unmount();
    setup({ defaultPlan: 'team' });
    expect(screen.getByRole('radio', { name: 'Team' }).checked).toBe(true);
  });

  it('marks every plan cell with its column, so the narrow layout can keep one', async () => {
    const { container } = setup();
    const marked = [...container.querySelectorAll('[data-plan]')];
    expect(marked).toHaveLength(3 + 12);
    expect(new Set(marked.map((c) => c.dataset.plan))).toEqual(new Set(['0', '1', '2']));
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: 'Company' })));
    expect(screen.getByRole('radio', { name: 'Company' }).checked).toBe(true);
  });

  it('narrow: hides every other plan column through the chosen radio, with no script, for up to eight plans', () => {
    const css = cssOf();
    const narrow = css.slice(css.indexOf('@container'));
    for (let i = 0; i < 8; i += 1) {
      expect(narrow).toContain(`input[value="${i}"]:checked`);
      expect(narrow).toContain(`[data-plan]:not([data-plan="${i}"])`);
    }
    expect(narrow).toMatch(/display:none/);
  });

  it('more than eight plans keep the feature column at its width on a phone: the narrow sizing needs the switch', () => {
    const css = cssOf();
    const narrow = css.slice(css.indexOf('@container'));
    const shrink = rulesOf(narrow).filter((r) => /min-width:0/.test(r.body));
    expect(shrink.length).toBeGreaterThan(0);
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `e${i}`, name: `Edition ${i + 1}` }));
    const features = [
      { name: 'Single sign-on with SAML', values: { e0: false, e8: true } },
      { name: 'Audit log retention', values: { e0: '7 days', e8: '1 year' } },
    ];
    const cellsOf = (container) => [...container.querySelectorAll('thead th, th[scope="row"]')];
    const reached = (container) => cellsOf(container).filter((cell) => shrink.some((r) => cell.matches(r.selector)));
    const nine = render(<FeatureMatrix label="Editions" plans={many} features={features} />);
    expect(nine.container.querySelector('.ef-matrix__switch')).toBeNull();
    expect(reached(nine.container)).toEqual([]);
    nine.unmount();
    const three = render(<FeatureMatrix label="Plans" plans={PLANS} features={FEATURES} />);
    expect(reached(three.container).length).toBe(cellsOf(three.container).length);
  });

  it('one plan draws no switch', () => {
    render(<FeatureMatrix label="Plan" plans={[PLANS[0]]} features={FEATURES} />);
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });
});

describe('FeatureMatrix layout', () => {
  const rules = rulesOf(cssOf());
  const body = (sel) =>
    rules
      .filter((r) =>
        r.selector
          .split(',')
          .map((s) => s.trim())
          .includes(sel),
      )
      .map((r) => r.body)
      .join(';');

  it('keeps the header row and the first column in place while the table scrolls, on an opaque ground', () => {
    expect(body('.ef-matrix__table thead th')).toMatch(/position:sticky/);
    expect(body('.ef-matrix__table thead th')).toMatch(/inset-block-start:0/);
    expect(body('.ef-matrix__table th[scope="row"]')).toMatch(/position:sticky/);
    expect(body('.ef-matrix__table th[scope="row"]')).toMatch(/inset-inline-start:0/);
    expect(body('.ef-matrix__table th[scope="row"]')).toMatch(/background:var\(--surface-card\)/);
  });

  it('the scroll box holds the hidden words of its cells, so cells scrolled out of view do not widen the page', () => {
    expect(body('.ef-matrix__sr')).toMatch(/position:absolute/);
    expect(body('.ef-matrix__scroll')).toMatch(/position:relative/);
    expect(body('.ef-matrix__scroll')).toMatch(/overflow:auto/);
  });

  it('uses logical properties only, so it mirrors in RTL', () => {
    expect(cssOf()).not.toMatch(/(margin|padding|border)-(left|right)|[^-]left:|[^-]right:|text-align:(left|right)/);
  });

  it('no plans or no features says so instead of an empty table', () => {
    render(<FeatureMatrix label="Plans" plans={[]} features={FEATURES} />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByText('Nothing to compare yet.')).toBeTruthy();
  });
});

// Channels or integrations side by side are many columns: compact sizes each to its words, so 11 fit a 75rem page.
describe('FeatureMatrix size="compact"', () => {
  const plans = Array.from({ length: 11 }, (_, i) => ({ id: `c${i}`, name: `C${i}` }));
  const features = [{ name: 'Post', values: Object.fromEntries(plans.map((p, i) => [p.id, i < 4 ? true : 'soon'])) }];

  it('marks the root and draws a Coming soon cell as a clock with its words for screen readers', () => {
    const { container } = render(<FeatureMatrix label="Channels" size="compact" plans={plans} features={features} />);
    expect(container.querySelector('[data-slot="feature-matrix"]').dataset.size).toBe('compact');
    const soon = container.querySelector('td[data-value="soon"]');
    expect(soon.querySelector('.ef-badge')).toBeNull();
    expect(soon.querySelector('[data-slot="icon"]')).not.toBeNull();
    expect(soon.querySelector('.ef-matrix__sr').textContent).toBe('Coming soon');
    render(<FeatureMatrix label="Kanal" lang="id" size="compact" plans={plans} features={features} />);
    expect(screen.getAllByText('Segera hadir').length).toBeGreaterThan(0);
  });

  it('the default keeps the 8rem columns and the Coming soon badge', () => {
    const { container } = render(<FeatureMatrix label="Channels" plans={plans} features={features} />);
    expect(container.querySelector('[data-slot="feature-matrix"]').dataset.size).toBeUndefined();
    expect(container.querySelector('td[data-value="soon"] .ef-badge')).not.toBeNull();
  });

  // 8rem row header + 11 columns of 4.5rem is 57.5rem, under the 75rem content of a 1440px page; at 8rem it is 98rem.
  it('the compact columns are 4.5rem at least, with an 8rem row header', () => {
    const css = cssOf();
    const head = rulesOf(css).find((r) => r.selector === '.ef-matrix[data-size="compact"] .ef-matrix__table thead th');
    expect(head.body).toContain('min-width:4.5rem');
    const row = rulesOf(css).find(
      (r) => r.selector === '.ef-matrix[data-size="compact"] .ef-matrix__table th[scope="row"]',
    );
    expect(row.body).toContain('min-width:8rem');
  });
});

// A page that compares channels groups its columns: what works today, what comes next.
describe('FeatureMatrix planGroups and plan state', () => {
  const plans = [
    { id: 'a', name: 'Alpha', group: 'on', state: 'available' },
    { id: 'b', name: 'Beta', group: 'on', state: 'available' },
    { id: 'c', name: 'Gamma', group: 'soon' },
    { id: 'd', name: 'Delta' },
  ];
  const planGroups = [
    { id: 'on', label: 'Available', state: 'available' },
    { id: 'soon', label: 'Coming soon' },
  ];
  const features = [{ name: 'Post', values: { a: true, b: true, c: 'soon', d: false } }];

  it('heads each run of plans with a colgroup header cell spanning them, over the plan names', () => {
    const { container } = render(
      <FeatureMatrix label="Channels" plans={plans} planGroups={planGroups} features={features} />,
    );
    const rows = container.querySelectorAll('thead tr');
    expect(rows).toHaveLength(2);
    const heads = [...rows[0].querySelectorAll('th')].map((th) => [
      th.textContent,
      th.getAttribute('scope'),
      th.colSpan,
    ]);
    expect(heads).toEqual([
      ['Available', 'colgroup', 2],
      ['Coming soon', 'colgroup', 1],
    ]);
    expect(rows[0].lastElementChild.tagName).toBe('TD');
    expect([...container.querySelectorAll('colgroup')].map((c) => c.span)).toEqual([1, 2, 1, 1]);
    expect(screen.getByRole('columnheader', { name: 'Available' })).toBeTruthy();
  });

  it('marks the state of a plan and a group, and colours available names in the success ink', () => {
    const { container } = render(
      <FeatureMatrix label="Channels" plans={plans} planGroups={planGroups} features={features} />,
    );
    const head = (name) =>
      [...container.querySelectorAll('thead th[scope="col"]')].find((th) => th.textContent === name);
    expect(head('Alpha').dataset.state).toBe('available');
    expect(head('Gamma').dataset.state).toBeUndefined();
    const css = cssOf();
    expect(
      rulesOf(css).find((r) => r.selector.includes('thead th[data-state="available"] .ef-matrix__name')).body,
    ).toContain('--status-success-text');
    expect(container.querySelector('.ef-matrix__groups th[data-state="available"]')).not.toBeNull();
  });

  it('draws no group row without planGroups, as before', () => {
    const { container } = render(<FeatureMatrix label="Channels" plans={plans} features={features} />);
    expect(container.querySelectorAll('thead tr')).toHaveLength(1);
    expect(container.querySelector('colgroup')).toBeNull();
  });
});
