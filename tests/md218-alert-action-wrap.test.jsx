// MD218: a long AlertAction label wraps inside the card. jsdom has no layout, so the width itself is measured in Chromium by
// scripts/check_alert_action.mjs; this file pins the rules that make it hold and that the browser check is wired into CI.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync('components/feedback/Alert.jsx', 'utf8');
const rules = source.split('\n');
const rule = (selector) => rules.find((line) => line.startsWith(selector)) ?? '';

describe('the Button inside an Alert action may wrap', () => {
  it('the Button inside it is capped at the item and may wrap', () => {
    const line = rule('.ef-alert__action .ef-btn{');
    expect(line).toContain('max-width:100%');
    expect(line).toContain('white-space:normal');
  });

  it('each size keeps its own control height as the minimum, not as a fixed height', () => {
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      const line = rule(`.ef-alert__action .ef-btn--${size}:not(.ef-btn--link){`);
      expect(line).toContain('height:auto');
      expect(line).toContain(`min-height:var(--control-h-${size})`);
      // The Button's own line height stays: a short label's text must not move by a sub-pixel (pixel-identical to main at 1280px).
      expect(line).not.toContain('line-height');
    }
  });

  it('only tokens are used: no raw length or colour in the new rules', () => {
    const added = rules.filter((l) => l.includes('.ef-alert__action .ef-btn'));
    expect(added.length).toBeGreaterThanOrEqual(6);
    // The one literal is the 1px sm padding (see the next test); every other length is a token.
    for (const l of added) expect(l.replace('padding-block:1px', '')).not.toMatch(/\d+px|#[0-9a-f]{3,8}\b|rgb\(/i);
  });

  // At compact density sm is 24px high (tokens/spacing.css). A 2px padding-block makes a short sm label 25.5px there
  // (13px x 1.5 line height + 4px + 2px border), so sm uses 1px (23.5px, under the 24px minimum). The browser check measures it in compact density.
  it('sm keeps a 1px padding-block, so a short label is still its minimum height at compact density', () => {
    const line = rule(`.ef-alert__action .ef-btn--sm:not(.ef-btn--link){`);
    expect(line).toContain('padding-block:1px');
    expect(line).not.toContain('padding-block:var(--space-0-5)');
  });
});

describe('the browser check', () => {
  it('runs in the smoke job of checks.yml (jsdom cannot measure the width)', () => {
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_alert_action.mjs');
  });
});
