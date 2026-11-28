import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// MD165: in dark, --surface-sunken (#2F2822) is lighter than --surface-card (#26201B), so the name points the
// wrong way. Components read it for two jobs: a well inside a card (should recede) and the quiet hover fill
// (lighter in dark, darker in light). One value cannot serve both, so design-tokens splits them (DT37) and the
// hover fill has its own tokens, --state-hover-on-card, -panel and -window. A hover, focus-highlight or open
// rule reads one of those, never the sunken surface, so the split changes no hover when it lands.

const HOVER_SELECTOR = /:hover|:focus|:active|\[data-highlighted|\[data-state=open\]/;
const HOVER_TOKEN = /^var\(--state-hover-on-(?:card|panel|window)\)$/;
const files = execFileSync('git', ['ls-files', 'components/*.jsx'], { encoding: 'utf8' }).split('\n').filter(Boolean);

function hoverRules(text) {
  const out = [];
  for (const rule of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = rule[1].trim();
    if (!HOVER_SELECTOR.test(selector)) continue;
    for (const d of rule[2].matchAll(/(?<![\w-])background(?:-color)?\s*:\s*([^;}]*)/g)) out.push({ selector, value: d[1].trim() });
  }
  return out;
}

describe('hover fill tokens (MD165)', () => {
  it('no hover, focus, active or open rule paints the sunken surface', () => {
    const bad = files.flatMap((file) => hoverRules(readFileSync(file, 'utf8')).filter((r) => r.value === 'var(--surface-sunken)').map((r) => `${file} ${r.selector}`));
    expect(bad).toEqual([]);
  });

  it('every quiet hover fill reads a --state-hover-on-* token', () => {
    const rules = files.flatMap((file) => hoverRules(readFileSync(file, 'utf8')).map((r) => ({ file, ...r })));
    const tokens = rules.filter((r) => HOVER_TOKEN.test(r.value));
    expect(tokens.length).toBeGreaterThanOrEqual(40);
  });

  it('keeps the tokens the rules read: all three exist in light and dark', () => {
    const css = readFileSync('tokens/colors.css', 'utf8');
    for (const name of ['card', 'panel', 'window']) expect(css.match(new RegExp(`--state-hover-on-${name}:`, 'g')).length, name).toBeGreaterThanOrEqual(2);
  });
});
