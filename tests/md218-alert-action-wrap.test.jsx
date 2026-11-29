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
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl'])
      expect(rule(`.ef-alert__action .ef-btn--${size}{`)).toContain(`--ef-alert-action-h:var(--control-h-${size})`);
    const line = rules.find((l) => l.includes(':not(.ef-btn--link):is(.ef-btn--xs,') && l.includes('min-height')) ?? '';
    expect(line).toContain('height:auto');
    expect(line).toContain('min-height:var(--ef-alert-action-h)');
    // The Button's own line height stays: a short label's text must not move by a sub-pixel (pixel-identical to main at 1280px).
    expect(line).not.toContain('line-height');
  });

  it('only tokens are used: no raw length or colour in the new rules', () => {
    const added = rules.filter((l) => l.includes('.ef-alert__action .ef-btn'));
    expect(added.length).toBeGreaterThanOrEqual(7);
    for (const l of added) expect(l).not.toMatch(/\d+px|#[0-9a-f]{3,8}\b|rgb\(/i);
  });
});

describe('the browser check', () => {
  it('runs in the smoke job of checks.yml (jsdom cannot measure the width)', () => {
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_alert_action.mjs');
  });
});
