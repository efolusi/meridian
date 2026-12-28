import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import { VerdictPill } from '../components/display/VerdictPill.jsx';
import { rulesOf } from './helpers/component-css.mjs';
import { contrast } from '../scripts/contrast.mjs';
import { oklchToRgb } from '../scripts/oklch.mjs';
import { readTokenCss } from './helpers/token-css.mjs';

const src = readFileSync('components/display/VerdictPill.jsx', 'utf8');
const css = src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
const rules = rulesOf(css);
const rule = (sel) => rules.find((r) => r.selector === sel)?.body ?? '';

describe('VerdictPill words and structure', () => {
  it.each([
    ['allow', undefined, 'Allowed'],
    ['deny', undefined, 'Denied'],
    ['allow', 'id', 'Diizinkan'],
    ['deny', 'id-ID', 'Ditolak'],
  ])('%s in %s says %s', (verdict, lang, word) => {
    const { container } = render(<VerdictPill verdict={verdict} lang={lang} />);
    expect(container.querySelector('.ef-verdict__word').textContent).toBe(word);
    expect(container.firstChild.className).toContain(`ef-verdict--${verdict}`);
  });

  it('falls back to the English word, marked as English, for another language', () => {
    const { container } = render(<VerdictPill verdict="deny" lang="fr" />);
    const w = container.querySelector('.ef-verdict__word > span');
    expect(w.getAttribute('lang')).toBe('en');
    expect(w.textContent).toBe('Denied');
  });

  it('reads as one phrase, word then comma then the whole caption, with the icon hidden', () => {
    const caption = 'service was down because the resolver did not answer';
    const { container } = render(<VerdictPill verdict="deny" caption={caption} />);
    const root = container.firstChild;
    expect(root.textContent).toBe(`Denied, ${caption}`);
    expect(container.querySelector('.ef-verdict__cap').getAttribute('title')).toBe(caption);
    expect(container.querySelector('[data-slot="icon"]').getAttribute('aria-hidden')).toBe('true');
  });

  it('leaves no gap and no separator without a caption', () => {
    const { container } = render(<VerdictPill verdict="allow" />);
    expect(container.querySelector('.ef-verdict__cap')).toBeNull();
    expect(container.querySelector('.ef-verdict__sep')).toBeNull();
  });

  it('is never a tab stop', () => {
    const html = renderToString(<VerdictPill verdict="deny" caption="rule 1" />);
    expect(html).not.toMatch(/tabindex|<button|<a /);
    expect(html).not.toMatch(/style="/);
  });

  it('draws a skeleton hidden from assistive technology while loading', () => {
    const { container } = render(<VerdictPill loading />);
    expect(container.firstChild.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.ef-verdict__bar')).not.toBeNull();
    expect(container.textContent).toBe('');
  });

  it('passes axe with and without a caption', async () => {
    const { container } = render(
      <div lang="en">
        <VerdictPill verdict="allow" caption="rule 3" />
        <VerdictPill verdict="deny" />
        <VerdictPill loading />
      </div>,
    );
    // jsdom has no canvas, so axe's colour rule cannot run here; the contrast tests below and the browser pass own it.
    const res = await axe.run(container, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(res.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('VerdictPill CSS from the spec', () => {
  it('takes its sizes from tokens: 20 min height, 6 and 8 padding, 4 icon gap, 8 caption gap', () => {
    expect(rule('.ef-verdict__pill')).toMatch(/min-height:20px/);
    expect(rule('.ef-verdict__pill')).toMatch(/padding:0 var\(--space-2\) 0 var\(--space-1-5\)/);
    expect(rule('.ef-verdict__pill')).toMatch(/gap:var\(--space-1\)/);
    expect(rule('.ef-verdict')).toMatch(/gap:var\(--space-2\)/);
    expect(rule('.ef-verdict__pill')).toMatch(
      /font-size:var\(--text-2xs\);line-height:16px;font-weight:var\(--weight-medium\)/,
    );
    expect(rule('.ef-verdict__cap')).toMatch(/font-size:var\(--text-xs\);line-height:16px;color:var\(--text-muted\)/);
  });

  it('truncates the caption and never the word', () => {
    expect(rule('.ef-verdict__cap')).toMatch(/text-overflow:ellipsis/);
    expect(rule('.ef-verdict__pill')).toMatch(/white-space:nowrap/);
    expect(rule('.ef-verdict__pill')).toMatch(/flex:none/);
  });

  it('has no motion and no hover at all', () => {
    expect(css).not.toMatch(/transition|animation|:hover|@keyframes/);
  });

  it('raises the tint under more contrast', () => {
    expect(css).toMatch(
      /@media \(prefers-contrast:more\)\{\.ef-verdict\{--ef-verdict-t:var\(--opacity-increased\)\}\}/,
    );
  });
});

// Contrast on the tokens: the word on its opaque ground, and the caption on the card, a hovered row and a selected
// row in copper and in an olive --accent, in light and dark, normal and more contrast.
const colors = readTokenCss('colors.css');
const effects = readTokenCss('effects.css');
const vars = (t) => Object.fromEntries([...t.matchAll(/(--[\w-]+):([^;}]+)/g)].map(([, n, v]) => [n, v.trim()]));
const block = (text, sel, from = 0) => {
  const s = text.indexOf(`${sel}{`, from);
  return s < 0 ? '' : text.slice(s, text.indexOf('\n}', s));
};
const mediaBlock = (text, media, sel) => {
  const m = text.indexOf(`${media}{`);
  return m < 0 ? '' : block(text, sel, m);
};
const lightC = vars(block(colors, ':root,[data-theme="light"]'));
const darkC = { ...lightC, ...vars(block(colors, '[data-theme="dark"]')) };
const icLight = vars(mediaBlock(colors, '@media (prefers-contrast:more)', ':root,[data-theme="light"]'));
const icDark = vars(
  colors
    .slice(colors.indexOf('@media (prefers-contrast:more)', colors.indexOf('@media (prefers-contrast:more)') + 1))
    .match(/\[data-theme="dark"\]\{([^}]*)/)?.[1] ?? '',
);
const eff = vars(effects);
const hex = (h) => {
  const n = parseInt(h.slice(1, 7), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const OLIVE = { light: '#3c4110', dark: '#c3c88a' };
function toRgb(table, value) {
  let v = value;
  for (let i = 0; i < 12 && /^var\(/.test(v); i += 1) v = table[/var\((--[\w-]+)\)/.exec(v)[1]];
  if (/^#/.test(v)) return hex(v);
  const rgba = /^rgba?\(([^)]+)\)/.exec(v);
  if (rgba) return rgba[1].split(',').slice(0, 3).map(Number);
  throw new Error(`cannot resolve ${value} -> ${v}`);
}
const mix = (a, b, w) => a.map((c, i) => c * w + b[i] * (1 - w));
const ratio = (a, b) => contrast(`rgb(${a.join(',')})`, `rgb(${b.join(',')})`);
// --accent-subtle for an olive accent, the way the tokens derive it in light: oklch(from var(--accent) 0.937 c*0.37 h+turn),
// where the turn may hold clamp(0, h - X, N) terms that shrink it near the success hue.
function oliveSubtle(theme) {
  const base = hex(OLIVE[theme]).map((c) => c / 255);
  const lin = base.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
  const m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
  const s = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  const rule = (theme === 'light' ? colors : colors.slice(colors.indexOf('[data-theme="dark"]'))).match(
    /--accent-subtle:oklch\(from var\(--accent\) ([\d.]+) calc\(c \* ([\d.]+)\) calc\(h ([^)]*(?:\([^)]*\)[^)]*)*)\)\)/,
  );
  let turn = 0;
  for (const [, sign, term] of rule[3].matchAll(/([+-]) (clamp\(0, ?h - [\d.]+, ?[\d.]+\)|[\d.]+(?![\d.,]))/g)) {
    const c = term.match(/clamp\(0, ?h - ([\d.]+), ?([\d.]+)\)/);
    const v = c ? Math.min(Math.max(H - Number(c[1]), 0), Number(c[2])) : Number(term);
    turn += sign === '-' ? -v : v;
  }
  const out = oklchToRgb(`oklch(${rule[1]} ${C * Number(rule[2])} ${H + turn})`);
  return [out.r, out.g, out.b];
}

const CASES = [
  ['light', lightC, false],
  ['dark', darkC, false],
  ['light', { ...lightC, ...icLight }, true],
  ['dark', { ...darkC, ...icDark }, true],
];

describe('VerdictPill contrast', () => {
  it.each(CASES)('%s (more contrast: %s): the word holds 4.5:1 on its ground', (theme, t, ic) => {
    const card = toRgb(t, 'var(--surface-card)');
    const w = Number(ic ? eff['--opacity-increased'] : eff['--opacity-pill']);
    for (const role of ['--status-success-solid', '--status-danger-solid']) {
      const c = toRgb(t, `var(${role})`);
      expect(ratio(c, mix(c, card, w)), `${role}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(CASES)(
    '%s (more contrast: %s): the caption holds 4.5:1 on the card, a hovered row and a copper or olive selected row',
    (theme, t) => {
      const muted = toRgb(t, 'var(--text-muted)');
      const card = toRgb(t, 'var(--surface-card)');
      const grounds = {
        card,
        hover: toRgb(t, 'var(--state-hover-on-card)').length ? toRgb(t, 'var(--state-hover-on-card)') : card,
        copper: toRgb(t, 'var(--accent-subtle)'),
      };
      if (theme === 'light') grounds.olive = oliveSubtle('light');
      for (const [name, g] of Object.entries(grounds)) expect(ratio(muted, g), name).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('derives the olive selected row as design-tokens v0.20.0 does (#E9EDDA, from its changelog)', () => {
    expect(oliveSubtle('light').map((c) => Math.round(c))).toEqual([0xe9, 0xed, 0xda]);
  });

  it('measures an olive --accent the same way: the word ground does not change with the accent', () => {
    // The pill mixes over --surface-card, not over the row, so the accent never reaches the word's pair.
    expect(rule('.ef-verdict__pill')).toMatch(/var\(--surface-card\)\)/);
    expect(css).not.toMatch(/--accent/);
  });
});
