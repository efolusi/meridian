// MD218: a long AlertAction label wraps inside the card. jsdom has no layout, so the width itself is measured in Chromium by
// scripts/check_alert_action.mjs. The wrap rules for the Button live in Button and are pinned in md224-button-wrap-hook.test.jsx;
// this file pins that the Alert action opts in and that the browser check is wired into CI.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the Alert action', () => {
  it('opts in to the Button wrap rules', () => {
    expect(readFileSync('components/feedback/Alert.jsx', 'utf8')).toMatch(
      /data-slot="alert-action" data-wrap-buttons=""/,
    );
  });
});

describe('the browser check', () => {
  it('runs in the smoke job of checks.yml (jsdom cannot measure the width)', () => {
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_alert_action.mjs');
  });
});
