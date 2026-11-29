// MD211: one long unbreakable value (a host name) must not push a component past a 320px page. jsdom has no layout, so the
// measurement is tests/fixtures/md211-long-values.html, read at 320px by scripts/smoke_headless.mjs. This file pins what
// jsdom can see: the screen-reader chart tables sit in a clipped box (a table ignores width:1px and scrolled the page by
// itself), the full value stays reachable where a rule truncates it, and the fixture and the smoke stay wired to every case.
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BarChart } from '../components/data/BarChart.jsx';
import { LineChart } from '../components/data/LineChart.jsx';
import { DonutChart } from '../components/data/DonutChart.jsx';
import { EnvList } from '../components/code/EnvList.jsx';
import { SourceCard } from '../components/ai/SourceCard.jsx';

const LONG = 'ProductionEuWestFernwickInternalHostname.fernwick.example';
const series = [
  { label: LONG, value: 40 },
  { label: 'Short', value: 12 },
];
const read = (file) => readFileSync(file, 'utf8');

describe('the chart screen-reader table sits in a clipped box (MD211)', () => {
  const cases = [
    ['BarChart', 'ef-bars__sr', 'components/data/BarChart.jsx', () => <BarChart data={series} />],
    ['LineChart', 'ef-linechart__sr', 'components/data/LineChart.jsx', () => <LineChart data={series} />],
    ['DonutChart', 'ef-donut__sr', 'components/data/DonutChart.jsx', () => <DonutChart data={series} />],
  ];
  for (const [name, cls, file, make] of cases) {
    it(`${name}: the table is a child of .${cls}, not the clipped box itself`, () => {
      const { container } = render(make());
      const box = container.querySelector(`.${cls}`);
      expect(box.tagName).toBe('DIV');
      expect(box.querySelector(':scope > table')).not.toBeNull();
      expect(container.querySelector(`table.${cls}`)).toBeNull();
    });
    it(`${name}: the table is still in the accessibility tree with its label and values`, () => {
      render(make());
      const table = screen.getByRole('table');
      expect(table.textContent).toContain(LONG);
      expect(screen.getByRole('rowheader', { name: LONG })).toBeTruthy();
    });
    it(`${name}: the box keeps the visually-hidden rule (1px, clip, hidden overflow, nowrap, absolute)`, () => {
      const rule = new RegExp(`\\.${cls}\\{([^}]*)\\}`).exec(read(file))[1];
      for (const part of [
        'position:absolute',
        'width:1px',
        'height:1px',
        'overflow:hidden',
        'clip:rect(0 0 0 0)',
        'white-space:nowrap',
      ])
        expect(rule).toContain(part);
    });
  }
});

describe('EnvList keeps the full name and value reachable when a row truncates (MD211)', () => {
  const vars = [
    { name: 'DATABASE_URL_FOR_THE_PRIMARY_REGION', value: LONG },
    { name: 'API_TOKEN', value: 'tok_live_9a41kzt3m8q2c2d8', secret: true },
  ];

  it('puts the name and a visible value in title', () => {
    const { container } = render(<EnvList vars={vars} />);
    const names = [...container.querySelectorAll('.ef-env__name')];
    expect(names.map((n) => n.getAttribute('title'))).toEqual(['DATABASE_URL_FOR_THE_PRIMARY_REGION', 'API_TOKEN']);
    expect(container.querySelectorAll('.ef-env__val')[0].getAttribute('title')).toBe(LONG);
  });

  it('never puts a masked secret in title, and does once it is revealed', () => {
    const { container } = render(<EnvList vars={vars} />);
    const secret = () => container.querySelectorAll('.ef-env__val')[1];
    expect(secret().textContent).toBe('••••••••');
    expect(secret().hasAttribute('title')).toBe(false);
    expect(container.innerHTML).not.toContain('tok_live_9a41kzt3m8q2c2d8');
    fireEvent.click(screen.getByRole('button', { name: 'Reveal secrets' }));
    expect(secret().getAttribute('title')).toBe('tok_live_9a41kzt3m8q2c2d8');
  });

  it('keeps the copy button named by the full variable name', () => {
    render(<EnvList vars={vars} />);
    expect(screen.getByRole('button', { name: 'Copy DATABASE_URL_FOR_THE_PRIMARY_REGION' })).toBeTruthy();
  });
});

describe('SourceCard keeps its domain as one text node of its own (MD211)', () => {
  it('wraps the domain in .ef-sourcecard__host so it can shrink inside the flex row', () => {
    const { container } = render(<SourceCard title="Title" domain={LONG} />);
    expect(container.querySelector('.ef-sourcecard__domain > .ef-sourcecard__host').textContent).toBe(LONG);
  });
});

describe('the long-value fixture and the smoke stay wired (MD211)', () => {
  const fixture = read('tests/fixtures/md211-long-values.html');
  const smoke = read('scripts/smoke_headless.mjs');
  const starters = read('scripts/smoke_starters.mjs');
  const components = [
    'BarChart',
    'LineChart',
    'DonutChart',
    'SourceCard',
    'EnvList',
    'ButtonTile',
    'Stat',
    'SectionHead',
    'Steps',
    'LegalDocument',
  ];

  it('has one case for each component', () => {
    for (const name of components) expect(fixture, name).toContain(`['${name}', () =>`);
  });
  it('is read by the headless smoke at 320px in both themes, and fails on a wide case or a sideways page', () => {
    expect(smoke).toContain('tests/fixtures/md211-long-values.html');
    expect(smoke).toMatch(/viewport: \{ width: 320,/);
    expect(smoke).toContain("['light', 'dark']");
    expect(smoke).toContain('md211.page > 0');
    expect(smoke).toContain('if (!c.ok)');
  });
  it('is checked for a sideways page and for an element outside its box', () => {
    expect(fixture).toContain('box.scrollWidth - box.clientWidth');
    expect(fixture).toContain('edge.right');
    expect(fixture).toContain('edge.left');
  });
  it('has a starter smoke for the ConsoleSettings member row', () => {
    expect(starters).toContain('june@fernwick.example');
    expect(starters).toContain('a long member address overflows');
  });
});

describe('each component states one rule for a long value (MD211)', () => {
  const css = (file) => read(file);
  it('ButtonTile, Stat, SectionHead, LegalDocument, SourceCard and Steps wrap with overflow-wrap', () => {
    expect(css('components/forms/ButtonTile.jsx')).toMatch(/\.ef-tile\{[^}]*overflow-wrap:break-word/);
    expect(css('components/forms/ButtonTile.jsx')).toContain('repeat(var(--ef-tile-columns,3),minmax(0,1fr))');
    expect(css('components/data/Stat.jsx')).toMatch(/\.ef-stat__value\{[^}]*min-width:0;overflow-wrap:break-word/);
    expect(css('components/marketing/Section.jsx')).toMatch(/\.ef-section-head\{[^}]*overflow-wrap:break-word/);
    expect(css('components/marketing/LegalDocument.jsx')).toMatch(/\.ef-legal\{overflow-wrap:break-word/);
    expect(css('components/ai/SourceCard.jsx')).toMatch(/\.ef-sourcecard\{[^}]*overflow-wrap:break-word/);
    expect(css('components/navigation/Steps.jsx')).toMatch(/\.ef-steps__content\{[^}]*overflow-wrap:break-word/);
  });
  it('EnvList truncates the name and the value with an ellipsis', () => {
    expect(css('components/code/EnvList.jsx')).toMatch(/\.ef-env__name\{[^}]*min-width:0;[^}]*text-overflow:ellipsis/);
    expect(css('components/code/EnvList.jsx')).toMatch(/\.ef-env__val\{[^}]*text-overflow:ellipsis/);
  });
});
