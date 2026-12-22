import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The brand focus ring in Meridian's base layer (MD342). A page that writes its own button, link, field or summary and
// has no :focus-visible rule of its own got the browser ring; a page that copied `outline:none` plus the ring lost it in
// forced colours. One rule in tokens/base.css draws it for every focusable element: a transparent 2px outline, which
// forced colours paint in a system colour, under the --focus-ring box-shadow, with a fallback when the token is missing.
// The browser half (light, dark, more contrast, forced colours) is scripts/check_focus_ring.mjs.
const base = readFileSync('tokens/base.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const FOCUSABLE = [
  'a',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]:not([contenteditable="false"])',
];
const RULE = `:where(${FOCUSABLE.join(',')}):focus-visible{outline:2px solid transparent;outline-offset:2px;box-shadow:var(--focus-ring,0 0 0 2px #FFFFFF,0 0 0 4px #7A4E2B)}`;

describe('the base focus ring', () => {
  it('draws a transparent outline under the brand ring on every focusable element, with a fallback ring', () => {
    expect(base).toContain(RULE);
  });

  it('sits in @layer meridian with zero specificity, so every component rule still wins', () => {
    const at = base.indexOf(RULE);
    const layer = base.indexOf('@layer meridian{');
    expect(layer).toBeGreaterThan(-1);
    expect(at).toBeGreaterThan(layer);
    const depth = [...base.slice(layer, at)].reduce((n, c) => n + (c === '{') - (c === '}'), 0);
    expect(depth).toBe(1);
    expect(RULE.startsWith(':where(')).toBe(true);
  });

  it('a link keeps its small corner on focus, and no base rule turns the outline off', () => {
    expect(base).toContain(':where(a:focus-visible){border-radius:var(--radius-sm)}');
    expect(base).not.toMatch(/:focus-visible\)?\{[^}]*outline:(none|0)/);
  });

  it('the fallback is the light ring of the tokens: the card ground and --brand-700', () => {
    const colors = readFileSync('tokens/colors.css', 'utf8');
    expect(colors).toContain('--brand-700: #7A4E2B;');
    expect(colors).toContain('--surface-card: #FFFFFF;');
    expect(colors).toContain('--focus-ring: 0 0 0 2px var(--focus-ring-offset),0 0 0 4px var(--focus-ring-color);');
  });

  it('the browser check runs in CI', () => {
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_focus_ring.mjs');
  });
});
