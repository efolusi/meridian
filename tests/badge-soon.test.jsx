import React from 'react';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../components/display/Badge.jsx';
import { FeatureCard } from '../components/marketing/FeatureCard.jsx';
import { rulesOf } from './helpers/component-css.mjs';

// A product page shows the product as it will ship; a part not built yet keeps its place with a "Coming soon" mark.
// Badge variant="soon" is that mark: its own words by default, an outline in the ink of whatever card or band holds it.
const cssOf = (file) => {
  const src = readFileSync(file, 'utf8');
  return src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
};
const bodyOf = (file, selector) =>
  rulesOf(cssOf(file))
    .filter((r) =>
      r.selector
        .split(/,(?![^(]*\))/)
        .map((s) => s.trim())
        .includes(selector),
    )
    .map((r) => r.body)
    .join(';');
const SURFACES = ['--surface-page', '--surface-card', '--surface-elevated', '--surface-sunken', '--surface-subtle'];
const MODES = ['light', 'dark', 'increased', 'increased-dark'];

describe('Badge variant="soon"', () => {
  it('says "Coming soon" when it is given no words, and the given words otherwise', () => {
    render(<Badge variant="soon" />);
    const mark = screen.getByText('Coming soon');
    expect(mark.className).toBe('ef-badge ef-badge--soon');
    render(<Badge variant="soon">Segera hadir</Badge>);
    expect(screen.getByText('Segera hadir').className).toBe('ef-badge ef-badge--soon');
  });

  it('says "Segera hadir" when the badge is in Indonesian, and keeps lang on the element', () => {
    render(<Badge variant="soon" lang="id" />);
    const mark = screen.getByText('Segera hadir');
    expect(mark.getAttribute('lang')).toBe('id');
    render(<Badge variant="soon" lang="id-ID" />);
    expect(screen.getAllByText('Segera hadir')).toHaveLength(2);
    const { container } = render(<Badge variant="soon" lang="fr" />);
    expect(container.querySelector('[lang="fr"] [lang="en"]').textContent).toBe('Coming soon');
    render(<Badge variant="soon" lang="ido" />);
    expect(screen.getAllByText('Segera hadir')).toHaveLength(2);
  });

  it('other variants still draw nothing of their own words', () => {
    const { container } = render(<Badge variant="outline" />);
    expect(container.textContent).toBe('');
  });

  it('is an outline on any surface: no ground, the strong edge, the primary ink, semibold', () => {
    const body = bodyOf('components/display/Badge.jsx', '.ef-badge--soon');
    expect(body).toMatch(/background:transparent/);
    expect(body).toMatch(/border-color:var\(--border-strong\)/);
    expect(body).toMatch(/(^|;)color:var\(--text-primary\)/);
    expect(body).toMatch(/font-weight:var\(--weight-semibold\)/);
  });

  it('takes the edge and ink of each toned card and band that can hold it', () => {
    const tones = { cocoa: 'cocoa', copper: 'copper', sand: 'sand', olive: 'olive' };
    for (const tone of Object.keys(tones)) {
      for (const [file, root] of [
        ['components/marketing/FeatureCard.jsx', '.ef-feature-card'],
        ['components/marketing/PostCard.jsx', '.ef-postcard'],
      ]) {
        const body = bodyOf(file, `${root}[data-tone="${tone}"] .ef-badge--soon`);
        expect(body, `${file} ${tone}`).toContain(`border-color:var(--tone-${tone}-edge)`);
        expect(body, `${file} ${tone}`).toContain(`color:var(--tone-${tone}-on-fill)`);
      }
    }
    for (const tone of ['peach', 'band', 'amber']) {
      expect(
        bodyOf('components/marketing/FeatureCard.jsx', `.ef-feature-card[data-tone="${tone}"] .ef-badge--soon`),
        tone,
      ).toContain(`color:var(--tone-${tone}-on-fill)`);
    }
    expect(bodyOf('components/marketing/Section.jsx', '.ef-section[data-tone="band-dark"] .ef-badge--soon')).toContain(
      'color:var(--tone-band-dark-on-fill)',
    );
    expect(
      bodyOf('components/marketing/Section.jsx', '.ef-section[data-tone="band-strong"] .ef-badge--soon'),
    ).toContain('color:var(--tone-band-strong-on-fill)');
    expect(bodyOf('components/marketing/Section.jsx', '.ef-section[data-tone="band"] .ef-badge--soon')).toContain(
      'color:var(--text-on-brand)',
    );
  });

  it('the contrast gate measures its words on every surface, card tone and band, in all four modes', () => {
    const report = spawnSync('python3', ['scripts/check_contrast.py'], { encoding: 'utf8' }).stdout;
    const pairs = [
      ...SURFACES.map((s) => ['--text-primary', s]),
      ...['cocoa', 'copper', 'sand', 'olive', 'peach', 'band', 'amber', 'band-strong', 'band-dark'].map((t) => [
        `--tone-${t}-on-fill`,
        `--tone-${t}-fill`,
      ]),
      ['--text-on-brand', '--surface-brand'],
    ];
    for (const mode of MODES) {
      for (const [fg, bg] of pairs) {
        expect(report, `${mode} ${fg} on ${bg}`).toMatch(
          new RegExp(`ok\\s+${mode}\\s+${fg}\\s+on ${bg}\\s+[\\d.]+:1\\s+\\(min 4\\.5, Badge soon`),
        );
      }
    }
  });
});

describe('FeatureCard badge', () => {
  it('puts the badge in a row with the icon, at the end, above the title', () => {
    const { container } = render(
      <FeatureCard icon="laptop" title="Apps" body="On your own devices." badge={<Badge variant="soon" />} />,
    );
    const head = container.querySelector('.ef-feature-card__head');
    expect(head).not.toBeNull();
    expect([...head.children].map((c) => c.className)).toEqual(['ef-feature-card__icon', 'ef-badge ef-badge--soon']);
    expect(head.nextElementSibling.className).toBe('ef-feature-card__title');
    expect(bodyOf('components/marketing/FeatureCard.jsx', '.ef-feature-card__head')).toMatch(
      /display:flex.*justify-content:space-between/,
    );
  });

  it('without an icon the badge still sits above the title', () => {
    const { container } = render(<FeatureCard title="Teams" badge={<Badge variant="soon" />} />);
    const head = container.querySelector('.ef-feature-card__head');
    expect([...head.children].map((c) => c.className)).toEqual(['ef-badge ef-badge--soon']);
  });

  it('a card with no badge draws the markup it drew before', () => {
    const { container } = render(<FeatureCard icon="laptop" title="Apps" body="On your own devices." />);
    expect(container.querySelector('.ef-feature-card__head')).toBeNull();
    expect(container.querySelector('.ef-feature-card').firstElementChild.className).toBe('ef-feature-card__icon');
  });
});
