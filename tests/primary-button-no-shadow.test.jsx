import { describe, expect, it } from 'vitest';
import { componentRules } from './helpers/component-css.mjs';

// A primary Button draws no shadow in any state (rest, hover, focus, pressed, disabled, loading), at the page sizes and
// at the app sizes. The approved pages raised it with a shadow; the owner asked for it to go, and design-tokens has no
// raised-action token. The focus ring is the one box-shadow a primary may draw.
const OTHER_VARIANTS = /\.ef-btn--(secondary|ghost|danger|brand|link|band)(?![\w-])/;
const BUTTON_CLASS = /\.ef-btn(?![\w-])|\.ef-btn--[\w-]+/;
// The subject of a selector: its last compound, after the last combinator outside brackets and parentheses.
const subjectOf = (part) =>
  part
    .trim()
    .split(/\s*[\s>+~]\s*(?![^([]*[)\]])/)
    .pop();
// A rule reaches a primary when the subject of one of its selectors is a button (its base, size or state classes) and
// names no other variant.
const reachesPrimary = (selector) =>
  selector
    .replace(/^@media[^{]*\{/, '')
    .split(/,(?![^(]*\))/)
    .map(subjectOf)
    .some((subject) => BUTTON_CLASS.test(subject) && !OTHER_VARIANTS.test(subject));
const shadowOf = (body) =>
  body
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d.startsWith('box-shadow:'))
    .map((d) => d.slice('box-shadow:'.length));

describe('a primary Button draws no shadow', () => {
  const rules = componentRules().filter((r) => reachesPrimary(r.selector) && shadowOf(r.body).length);

  it('finds the rules it guards (the focus ring of the button)', () => {
    expect(rules.some((r) => r.file === 'components/forms/Button.jsx' && r.selector === '.ef-btn:focus-visible')).toBe(
      true,
    );
  });

  it('every box-shadow a primary can reach is the focus ring, on :focus-visible only', () => {
    const extra = rules
      .filter(
        (r) => !(r.selector.includes(':focus-visible') && shadowOf(r.body).every((v) => v === 'var(--focus-ring)')),
      )
      .map((r) => `${r.file}: ${r.selector} {box-shadow:${shadowOf(r.body).join(', ')}}`);
    expect(extra).toEqual([]);
  });
});
