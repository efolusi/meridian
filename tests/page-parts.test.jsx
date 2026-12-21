import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Section } from '../components/marketing/Section.jsx';
import { Stage } from '../components/marketing/Stage.jsx';
import { THEMES, ratio, resolve } from './helpers/token-table.mjs';
import { contrast } from '../scripts/contrast.mjs';

// The parts a product landing page draws on its stage and its dark band (design-tokens v0.16.0).
const colors = readFileSync('tokens/colors.css', 'utf8');
const lightBlock = colors.match(/:root(?:,\s*\[data-theme="light"\])?\s*\{([\s\S]*?)\n\}/)[1];
const darkBlock = colors.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/)[1];

describe('tokens of the stage, the dark band and the drawings', () => {
  const SLOTS = [
    '--surface-stage',
    ...['fill', 'on-fill', 'muted', 'edge', 'action', 'on-action'].map((s) => `--tone-band-dark-${s}`),
    ...['ink', 'face-top', 'face-left', 'face-right', 'accent-top', 'accent-left', 'accent-right'].map((s) => `--illustration-${s}`),
    '--cocoa-925',
  ];

  it.each(SLOTS)('%s is defined in light', (name) => {
    expect(lightBlock).toMatch(new RegExp(`${name}:`));
  });

  it('the stage, the dark band fill and the plain faces change in dark; the accent faces do not', () => {
    for (const name of ['--surface-stage', '--tone-band-dark-fill', '--illustration-ink', '--illustration-face-top', '--illustration-face-left', '--illustration-face-right']) {
      expect(darkBlock, name).toMatch(new RegExp(`${name}:`));
    }
    for (const name of ['--illustration-accent-top', '--illustration-accent-left', '--illustration-accent-right']) {
      expect(darkBlock, name).not.toMatch(new RegExp(`${name}:`));
    }
  });

  it('the lock names v0.16.0', () => {
    expect(JSON.parse(readFileSync('tokens/design-tokens.lock.json', 'utf8')).ref).toBe('v0.16.0');
  });
});

describe('icons a product page needs', () => {
  const NEW = ['fingerprint', 'layers', 'mouse-pointer', 'signal', 'wifi', 'battery', 'key-round'];

  it.each(NEW)('%s is a Lucide glyph: 24 by 24, stroke 2 in currentColor, round caps', (name) => {
    const svg = readFileSync(`assets/icons/${name}.svg`, 'utf8');
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">/);
    expect(svg).not.toMatch(/class=|<!--/);
  });

  it('the Lucide licence still ships beside them', () => {
    expect(readFileSync('assets/icons/LICENSE-Lucide.txt', 'utf8')).toContain('ISC License');
  });
});

const cssOf = (file) => {
  const src = readFileSync(file, 'utf8');
  return src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
};
// A colour at an alpha, laid over an opaque ground, as the browser paints color-mix(<c> p%, transparent).
const over = (fg, alpha, bg) => {
  const ch = (c) => c.match(/\d+/g).map(Number);
  const [a, b] = [ch(fg), ch(bg)];
  return `rgb(${a.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha))).join(', ')})`;
};

describe('Section tone="band-dark": the dark panel further down a product page', () => {
  it('puts the content in one raised panel inside the container, and keeps the other tones as they were', () => {
    const { rerender } = render(
      <Section tone="band-dark" data-testid="s">
        <p>apps</p>
      </Section>,
    );
    const s = screen.getByTestId('s');
    expect(s.getAttribute('data-tone')).toBe('band-dark');
    const panel = s.querySelector('.ef-section__inner > .ef-section__panel');
    expect(panel.textContent).toBe('apps');
    for (const tone of ['band', 'band-strong', 'default']) {
      rerender(
        <Section tone={tone} data-testid="s">
          <p>x</p>
        </Section>,
      );
      expect(screen.getByTestId('s').querySelector('.ef-section__panel'), tone).toBeNull();
    }
  });

  it('paints the panel from the band tokens and raises it with shadow.lg, whose ring draws its edge in dark', () => {
    const css = cssOf('components/marketing/Section.jsx');
    expect(css).toMatch(
      /\.ef-section\[data-tone="band-dark"\] \.ef-section__panel\{[^}]*border-radius:var\(--radius-xl\)[^}]*background:var\(--tone-band-dark-fill\)[^}]*color:var\(--tone-band-dark-on-fill\)[^}]*box-shadow:var\(--shadow-lg\)/,
    );
    expect(css).toMatch(
      /\.ef-section\[data-tone="band-dark"\] :is\(\.ef-section-head__eyebrow,\.ef-section-head__lede\)\{color:var\(--tone-band-dark-muted\)\}/,
    );
  });

  it('gives a primary button the band action and a secondary one the band edge, as on band-strong', () => {
    const css = cssOf('components/marketing/Section.jsx');
    expect(css).toMatch(
      /\.ef-section\[data-tone="band-dark"\] \.ef-btn--primary\{[^}]*background:var\(--tone-band-dark-action\)[^}]*border-color:var\(--tone-band-dark-action\)[^}]*color:var\(--tone-band-dark-on-action\)/,
    );
    expect(css).toMatch(/\.ef-section\[data-tone="band-dark"\] \.ef-btn--secondary\{[^}]*border-color:var\(--tone-band-dark-edge\)[^}]*color:var\(--tone-band-dark-on-fill\)/);
    expect(css).toContain(
      '.ef-section[data-tone="band-dark"] .ef-btn--primary:is(:disabled,[aria-disabled="true"],[data-disabled]):not([data-loading]){opacity:.45}',
    );
  });

  it('a plain FeatureCard and an outline Badge on the band read in light and dark', () => {
    const css = cssOf('components/marketing/Section.jsx');
    expect(css).toMatch(/\.ef-section\[data-tone="band-dark"\] \.ef-feature-card:not\(\[data-tone\]\)\{[^}]*background:color-mix\(in oklch,var\(--tone-band-dark-on-fill\) 6%,transparent\)/);
    expect(css).toMatch(/\.ef-section\[data-tone="band-dark"\] \.ef-badge--outline\{[^}]*border-color:var\(--tone-band-dark-edge\)[^}]*color:var\(--tone-band-dark-on-fill\)/);
    for (const [theme, t] of THEMES) {
      const band = resolve(t, '--tone-band-dark-fill');
      const card = over(resolve(t, '--tone-band-dark-on-fill'), 0.06, band);
      expect(contrast(resolve(t, '--tone-band-dark-on-fill'), card), `${theme} card text`).toBeGreaterThanOrEqual(4.5);
      const disc = over(resolve(t, '--tone-band-dark-muted'), 0.18, card);
      expect(contrast(resolve(t, '--tone-band-dark-muted'), disc), `${theme} card icon`).toBeGreaterThanOrEqual(3);
      expect(ratio(t, '--tone-band-dark-edge', '--tone-band-dark-fill'), `${theme} badge edge`).toBeGreaterThanOrEqual(3);
      expect(contrast(resolve(t, '--tone-band-dark-edge'), card), `${theme} badge edge on a card`).toBeGreaterThanOrEqual(3);
      expect(contrast(resolve(t, '--tone-band-dark-on-fill'), card), `${theme} badge text on a card`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('Stage: the ground behind a drawing', () => {
  it('holds the drawing, hidden from assistive tech, and the parts laid over it', () => {
    render(
      <Stage art={<svg data-testid="art" />} data-testid="st">
        <p>Run a command on web1</p>
      </Stage>,
    );
    const st = screen.getByTestId('st');
    expect(st.getAttribute('data-slot')).toBe('stage');
    const art = st.querySelector('.ef-stage__art');
    expect(art.getAttribute('aria-hidden')).toBe('true');
    expect(art.contains(screen.getByTestId('art'))).toBe(true);
    expect(screen.getByText('Run a command on web1').closest('.ef-stage__art')).toBeNull();
  });

  it('draws no art wrapper without art, and forwards refs and classes', () => {
    const ref = React.createRef();
    render(<Stage ref={ref} className="hero-stage">x</Stage>);
    expect(ref.current.className).toBe('ef-stage hero-stage');
    expect(ref.current.querySelector('.ef-stage__art')).toBeNull();
  });

  it('paints surface.stage and gives the drawing the one drop shadow of docs/illustration.md', () => {
    const css = cssOf('components/marketing/Stage.jsx');
    expect(css).toMatch(/\.ef-stage\{[^}]*position:relative[^}]*border-radius:var\(--radius-xl\)[^}]*background:var\(--surface-stage\)/);
    expect(css).toContain(
      '.ef-stage__art{filter:drop-shadow(0 18px 28px color-mix(in srgb,var(--illustration-accent-right) 16%,transparent))}',
    );
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });

  it('text on the stage holds 4.5:1 in light and dark', () => {
    for (const [theme, t] of THEMES) {
      for (const ink of ['--text-primary', '--text-secondary', '--text-muted', '--text-link']) {
        expect(ratio(t, ink, '--surface-stage'), `${theme} ${ink}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('a Badge in a FeatureCard', () => {
  it('keeps its own width instead of stretching across the card', () => {
    expect(cssOf('components/marketing/FeatureCard.jsx')).toContain('.ef-feature-card>.ef-badge{align-self:flex-start}');
  });
});
