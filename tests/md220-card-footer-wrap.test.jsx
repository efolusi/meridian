// MD220: a CardFooter wraps its buttons, and a long label wraps inside its own Button. jsdom has no layout, so the geometry itself is
// measured in Chromium by scripts/check_card_footer.mjs. The wrap rules for the Button live in Button and are pinned in
// md224-button-wrap-hook.test.jsx; this file pins the footer row, that the footer opts in, and that the browser check is wired into CI.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync('components/display/Card.jsx', 'utf8');
const rule = (selector) => source.split('\n').find((line) => line.startsWith(selector)) ?? '';

describe('the CardFooter wraps', () => {
  it('the footer row wraps onto a second row when its buttons do not fit', () => {
    expect(rule('.ef-card__footer{')).toContain('flex-wrap:wrap');
  });

  it('the footer opts in to the Button wrap rules', () => {
    expect(source).toMatch(/data-slot="card-footer" data-wrap-buttons=""/);
  });
});

describe('the browser check', () => {
  it('runs in the smoke job of checks.yml (jsdom cannot measure the width)', () => {
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_card_footer.mjs');
  });
});
