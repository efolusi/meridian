import React from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { IntegrationGrid } from '../components/marketing/IntegrationGrid.jsx';
import { fileGlyph, sendGlyph } from '../components/runtime/glyphs.jsx';
import { rulesOf } from './helpers/component-css.mjs';
import { readFileSync } from 'node:fs';

// A product page lists every tool or integration it works with, built or not: each one with its mark, its name and its
// state, filterable by group and by text, and complete without JavaScript.
const ITEMS = [
  { id: 'pg', name: 'PostgreSQL', note: 'Query and back up', group: 'db', mark: fileGlyph },
  { id: 'my', name: 'MySQL', group: 'db', mark: 'database' },
  { id: 'rd', name: 'Redis', note: 'Read keys and streams', group: 'cache', mark: { src: '/redis.svg', alt: '' } },
  { id: 'nt', name: 'NATS JetStream', group: 'queue', mark: sendGlyph, state: 'soon' },
  { id: 'ks', name: 'Kafka', group: 'queue', state: 'soon', href: '/docs/kafka' },
];
const GROUPS = [
  { id: 'db', label: 'Databases' },
  { id: 'cache', label: 'Caches' },
  { id: 'queue', label: 'Message queues' },
];

const cssOf = () => {
  const src = readFileSync('components/marketing/IntegrationGrid.jsx', 'utf8');
  return src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
};
// An item shows when neither it nor its group section is hidden.
const visibleNames = (container) =>
  [...container.querySelectorAll('.ef-integrations__item:not([hidden])')]
    .filter((li) => !li.closest('section[hidden]'))
    .map((li) => li.querySelector('.ef-integrations__name').textContent);

describe('IntegrationGrid on the server', () => {
  it('renders every item, its group heading and its state in the HTML, before any script runs', () => {
    const html = renderToString(<IntegrationGrid label="Integrations" items={ITEMS} groups={GROUPS} />);
    for (const { name } of ITEMS) expect(html).toContain(name);
    for (const { label } of GROUPS) expect(html).toContain(label);
    expect(html.match(/Coming soon/g)).toHaveLength(2);
    expect(html).not.toMatch(/<li[^>]*hidden/);
  });

  it('hides the filter where scripting is off, so the page without JavaScript is the full list and no dead control', () => {
    const block = cssOf().match(/@media \(scripting:none\)\{([^{}]*)\{([^{}]*)\}\}/);
    expect(block, 'an @media (scripting:none) block').not.toBeNull();
    expect(block[1]).toMatch(/\.ef-integrations__bar/);
    expect(block[2]).toMatch(/display:none/);
  });
});

describe('IntegrationGrid items', () => {
  it('lists the items of each group under its heading, in the order of groups', () => {
    render(<IntegrationGrid label="Integrations" items={ITEMS} groups={GROUPS} />);
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(['Databases', 'Caches', 'Message queues']);
    const queues = screen.getByRole('list', { name: 'Message queues' });
    expect(
      within(queues)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['NATS JetStreamComing soon', 'KafkaComing soon']);
  });

  it('takes groups from the items, in order of first use, when no groups are given; one group draws no heading', () => {
    const { unmount } = render(<IntegrationGrid label="Tools" items={ITEMS} />);
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['db', 'cache', 'queue']);
    unmount();
    render(<IntegrationGrid label="Tools" items={ITEMS.map((i) => ({ ...i, group: undefined }))} />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('list', { name: 'Tools' }).children).toHaveLength(5);
  });

  it('says Coming soon in words, in the language of the grid, and marks the item for its edge', () => {
    const { container, unmount } = render(<IntegrationGrid label="Integrations" items={ITEMS} groups={GROUPS} />);
    expect(screen.getAllByText('Coming soon')).toHaveLength(2);
    expect(container.querySelectorAll('[data-state="soon"]')).toHaveLength(2);
    unmount();
    render(<IntegrationGrid label="Integrasi" items={ITEMS} groups={GROUPS} lang="id" />);
    expect(screen.getAllByText('Segera hadir')).toHaveLength(2);
  });

  it('draws an image mark with its alt text and its size, and a glyph mark hidden from assistive tech', () => {
    const { container } = render(
      <IntegrationGrid
        label="Integrations"
        items={[...ITEMS, { name: 'Valkey', mark: { src: '/v.svg', alt: 'Valkey logo' } }]}
      />,
    );
    const imgs = container.querySelectorAll('img');
    expect([...imgs].map((i) => i.getAttribute('alt'))).toEqual(['', 'Valkey logo']);
    for (const img of imgs) {
      expect(img.getAttribute('width')).toBe('28');
      expect(img.getAttribute('height')).toBe('28');
      expect(img.getAttribute('loading')).toBe('lazy');
    }
    const glyphMark = container.querySelector('[data-mark="glyph"]');
    expect(glyphMark.getAttribute('aria-hidden')).toBe('true');
    expect(glyphMark.querySelector('svg')).not.toBeNull();
  });

  it('makes an item with href one link, named by its name, note and state', () => {
    render(<IntegrationGrid label="Integrations" items={ITEMS} groups={GROUPS} />);
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/docs/kafka');
    expect(link.textContent).toBe('KafkaComing soon');
  });
});

describe('IntegrationGrid filter', () => {
  const setup = (props = {}) =>
    render(<IntegrationGrid label="Integrations" items={ITEMS} groups={GROUPS} {...props} />);

  it('is a labelled search field and a labelled group of radio buttons, All first and checked', () => {
    setup();
    expect(screen.getByRole('searchbox', { name: 'Filter by name' })).toBeTruthy();
    const group = screen.getByRole('radiogroup', { name: 'Group' });
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((r) => r.closest('label').textContent)).toEqual([
      'All5',
      'Databases2',
      'Caches1',
      'Message queues2',
    ]);
    expect(radios[0].checked).toBe(true);
  });

  it('typing keeps the items whose name, note or group matches, ignoring case and accents', async () => {
    const { container } = setup();
    const box = screen.getByRole('searchbox');
    await act(async () => fireEvent.change(box, { target: { value: 'KÉYS' } }));
    expect(visibleNames(container)).toEqual(['Redis']);
    const headings = () =>
      [...container.querySelectorAll('.ef-integrations__group:not([hidden]) h3')].map((h) => h.textContent);
    expect(headings()).toEqual(['Caches']);
    await act(async () => fireEvent.change(box, { target: { value: 'queue' } }));
    expect(visibleNames(container)).toEqual(['NATS JetStream', 'Kafka']);
    await act(async () => fireEvent.change(box, { target: { value: '  ' } }));
    expect(visibleNames(container)).toHaveLength(5);
  });

  it('a group hides the other groups with their headings, and counts only what the text leaves', async () => {
    const { container } = setup();
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: /Databases/ })));
    expect(visibleNames(container)).toEqual(['PostgreSQL', 'MySQL']);
    const shownHeadings = [...container.querySelectorAll('.ef-integrations__group:not([hidden]) h3')].map(
      (h) => h.textContent,
    );
    expect(shownHeadings).toEqual(['Databases']);
    await act(async () => fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'sql' } }));
    expect(screen.getByRole('radio', { name: /Caches/ }).closest('label').textContent).toBe('Caches0');
  });

  it('shows the count and announces it politely, once typing settles', async () => {
    vi.useFakeTimers();
    try {
      const { container } = setup();
      const live = container.querySelector('[role="status"]');
      expect(live.getAttribute('aria-live')).toBe('polite');
      expect(container.querySelector('.ef-integrations__count').textContent).toBe('Showing 5 of 5');
      // Nothing is announced on load: a screen reader hears the count only after the visitor filters.
      await act(async () => vi.advanceTimersByTime(2000));
      expect(live.textContent).toBe('');
      await act(async () => fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'redis' } }));
      await act(async () => vi.advanceTimersByTime(100));
      expect(live.textContent).toBe('');
      expect(container.querySelector('.ef-integrations__count').textContent).toBe('Showing 1 of 5');
      expect(live.textContent).toBe('');
      await act(async () => vi.advanceTimersByTime(500));
      expect(live.textContent).toBe('Showing 1 of 5');
    } finally {
      vi.useRealTimers();
    }
  });

  it('with nothing left, says so with the words typed and offers one button that shows everything again', async () => {
    const { container } = setup();
    const box = screen.getByRole('searchbox');
    await act(async () => fireEvent.change(box, { target: { value: 'zzz' } }));
    expect(visibleNames(container)).toEqual([]);
    expect(screen.getByText(/Nothing matches/).textContent).toContain('zzz');
    expect(screen.getByRole('button', { name: 'Show all' }).getAttribute('type')).toBe('button');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Show all' })));
    expect(box.value).toBe('');
    expect(visibleNames(container)).toHaveLength(5);
    expect(screen.getByRole('radio', { name: /All/ }).checked).toBe(true);
    expect(document.activeElement).toBe(box);
  });

  it('words that match only in other groups say the chosen group has nothing, not that nothing matches', async () => {
    setup();
    await act(async () => fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'redis' } }));
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: /Databases/ })));
    expect(screen.getByText('Nothing in this group matches.')).toBeTruthy();
    expect(screen.queryByText(/Nothing matches/)).toBeNull();
  });

  it('the check mark shows on the chosen group button only: the CSS that hides and shows it reaches the drawn icon', async () => {
    const { container } = setup();
    const rules = rulesOf(cssOf());
    // jsdom's selector engine trips on a quoted attribute selector after a pseudo-class, so a `parent>child` rule is
    // matched in two halves: the parent part against the icon's parent, the child part against the icon.
    const matcherOf = (rule) => {
      const at = rule.selector.lastIndexOf('>');
      const parent = rule.selector.slice(0, at);
      const child = rule.selector.slice(at + 1);
      return (el) => el.parentElement.matches(parent) && el.matches(child);
    };
    const hide = matcherOf(rules.find((r) => /display:none/.test(r.body) && r.selector.includes('__chip>')));
    const show = matcherOf(rules.find((r) => /display:inline-flex/.test(r.body) && r.selector.includes(':checked')));
    const marks = [...container.querySelectorAll('.ef-integrations__chip > *')].filter(
      (el) => el.querySelector('svg') || el.dataset.slot === 'icon',
    );
    expect(marks).toHaveLength(4);
    expect(marks.every(hide)).toBe(true);
    expect(marks.map(show)).toEqual([true, false, false, false]);
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: /Caches/ })));
    expect(marks.map(show)).toEqual([false, false, true, false]);
  });

  it('speaks Indonesian when lang is id, with Indonesian numbers', async () => {
    const many = Array.from({ length: 1200 }, (_, i) => ({ name: `Alat ${i}`, group: 'a' }));
    const { container } = render(<IntegrationGrid label="Integrasi" items={many} lang="id" />);
    expect(screen.getByRole('searchbox', { name: 'Saring menurut nama' })).toBeTruthy();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(container.querySelector('.ef-integrations__count').textContent).toBe('Menampilkan 1.200 dari 1.200');
    await act(async () => fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'tidak ada' } }));
    expect(screen.getByRole('button', { name: 'Tampilkan semua' })).toBeTruthy();
  });

  it('after server rendering and hydration, All brings back every item', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const ui = <IntegrationGrid label="Integrations" items={ITEMS} groups={GROUPS} />;
    host.innerHTML = renderToString(ui);
    await act(async () => hydrateRoot(host, ui));
    await act(async () => fireEvent.click(within(host).getByRole('radio', { name: /Caches/ })));
    expect(visibleNames(host)).toEqual(['Redis']);
    await act(async () => fireEvent.click(within(host).getByRole('radio', { name: /All/ })));
    expect(visibleNames(host)).toHaveLength(5);
    host.remove();
  });

  it('a language tag the browser does not know falls back to English numbers instead of throwing', () => {
    render(<IntegrationGrid label="Integrations" items={ITEMS} lang="not a tag" />);
    expect(screen.getByText('Showing 5 of 5')).toBeTruthy();
  });

  it('a filter that changes many items shows the top of the list right first and the rest over the next frames', async () => {
    vi.useFakeTimers();
    try {
      const many = Array.from({ length: 600 }, (_, i) => ({
        id: `t${i}`,
        name: i % 3 === 0 ? `alpha ${i}` : `beta ${i}`,
      }));
      const { container } = render(<IntegrationGrid label="Tools" items={many} />);
      const hiddenCount = () => container.querySelectorAll('.ef-integrations__item[hidden]').length;
      await act(async () => fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'alpha' } }));
      // 400 items change (every one not a multiple of three); the first frame takes the first 100 in the page.
      expect(hiddenCount()).toBe(100);
      expect(container.querySelector('[data-i="1"]').hidden).toBe(true);
      expect(container.querySelector('[data-i="599"]').hidden).toBe(false);
      await act(async () => vi.advanceTimersByTime(100));
      expect(hiddenCount()).toBe(400);
      expect(container.querySelector('[data-i="597"]').hidden).toBe(false);
      expect(container.querySelector('[data-i="599"]').hidden).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('filter={false} draws the full list with no controls', () => {
    setup({ filter: false });
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('no items says so, and draws no filter', () => {
    render(<IntegrationGrid label="Integrations" items={[]} />);
    expect(screen.getByText('Nothing to show yet.')).toBeTruthy();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});

describe('IntegrationGrid CSS', () => {
  it('draws a glyph mark plain: the ink of the text on the neutral square, no accent tint', () => {
    const css = cssOf();
    const glyph = rulesOf(css)
      .filter((r) => r.selector.includes('.ef-integrations__mark[data-mark="glyph"]'))
      .map((r) => r.body)
      .join(';');
    expect(glyph).toContain('color:var(--text-primary)');
    expect(glyph).not.toMatch(/accent/);
    expect(rulesOf(css).find((r) => r.selector === '.ef-integrations__mark').body).toContain(
      'background:var(--surface-subtle)',
    );
  });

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

  it('keeps long names inside the tile and lets the grid fit a 320px page', () => {
    expect(body('.ef-integrations__list')).toMatch(/minmax\(min\(100%,/);
    expect(body('.ef-integrations__text')).toMatch(/min-width:0/);
    expect(body('.ef-integrations__name')).toMatch(/overflow-wrap:anywhere/);
  });

  it('a Coming soon tile differs by its edge and its words, not by fading', () => {
    const soon = body('.ef-integrations__tile[data-state="soon"]') + body('[data-state="soon"] .ef-integrations__tile');
    expect(soon).toMatch(/border-style:dashed/);
    expect(cssOf()).not.toMatch(/opacity:\s*0?\.\d/);
  });

  it('uses logical properties only, so it mirrors in RTL', () => {
    expect(cssOf()).not.toMatch(/(margin|padding|border)-(left|right)|[^-]left:|[^-]right:|text-align:(left|right)/);
  });
});
