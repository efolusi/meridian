// MD248: the DonutChart row wraps in the library, so every consumer gets it. jsdom has no layout; the geometry is measured in Chromium by
// scripts/check_actions_wrap.mjs (scene "donut"). This file pins the rule and that the browser check is wired into CI.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync('components/data/DonutChart.jsx', 'utf8');
const rule = (selector) => source.split('\n').find((line) => line.startsWith(selector)) ?? '';

describe('the DonutChart row wraps', () => {
  it('the figure and the legend go to two rows when they do not fit', () => {
    expect(rule('.ef-donut{')).toContain('flex-wrap:wrap');
  });

  it('the figure keeps its size when the row wraps', () => {
    expect(rule('.ef-donut__figure{')).toContain('flex:none');
  });

  it('the docs site no longer carries its own wrap rule for it', () => {
    expect(readFileSync('site/site.css', 'utf8')).not.toMatch(/\.ef-donut\s*\{/);
  });
});

describe('the browser check', () => {
  it('has a donut scene and runs in the smoke job of checks.yml', () => {
    expect(readFileSync('scripts/check_actions_wrap.mjs', 'utf8')).toContain('donut:');
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_actions_wrap.mjs');
  });
});
