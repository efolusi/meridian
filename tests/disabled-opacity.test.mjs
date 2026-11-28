import { describe, expect, it } from 'vitest';
import { findDisabledOpacityLiterals, scanRepo } from '../scripts/check_disabled_opacity.mjs';

// MD168: one disabled rule. Controls dimmed by 0.45, 0.5, 0.4, 0.35 and 0.55 depending on who wrote them, while
// the token --opacity-disabled was read by nobody. A disabled rule reads the token; the primary Button and the
// solid IconButton go flat (opacity:1) because a faded copper fill leaves the label at 1.9:1 (MD74).

const bad = (css) => findDisabledOpacityLiterals(css).length;

describe('findDisabledOpacityLiterals', () => {
  it('fails a number in a rule for a disabled state', () => {
    expect(bad('.a:disabled{opacity:.45}')).toBe(1);
    expect(bad('.a[aria-disabled="true"]{cursor:not-allowed;opacity:.5}')).toBe(1);
    expect(bad('.a[data-disabled]{opacity: 0.4}')).toBe(1);
    expect(bad('.a--disabled{opacity:.45;cursor:not-allowed}')).toBe(1);
    expect(bad('.a:has(input:disabled){opacity:.45}')).toBe(1);
    expect(bad('.a:is(:disabled,[aria-disabled="true"],[data-disabled]){opacity:.45}')).toBe(1);
  });

  it('fails a var() with a fallback number: the token with a number beside it hides the literal', () => {
    expect(bad('.a:disabled{opacity:var(--opacity-disabled,.45)}')).toBe(1);
  });

  it('passes the token and a reset to full strength', () => {
    expect(bad('.a:disabled{opacity:var(--opacity-disabled)}')).toBe(0);
    expect(bad('.a--solid:is(:disabled,[data-disabled]){opacity:1;background:var(--surface-track)}')).toBe(0);
  });

  it('ignores opacity in rules that are not about a disabled state, and comments', () => {
    expect(bad('.a[data-dim]{opacity:.45}')).toBe(0);
    expect(bad('@keyframes x{50%{opacity:.45}}')).toBe(0);
    expect(bad('/* .a:disabled{opacity:.45} */ .b{color:red}')).toBe(0);
  });
});

describe('Meridian sources', () => {
  it('have no literal opacity in a disabled rule', () => {
    const lines = Object.entries(scanRepo()).flatMap(([file, list]) => list.map((f) => `${file}:${f.line} ${f.selector} opacity:${f.value}`));
    expect(lines).toEqual([]);
  });
});
