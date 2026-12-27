import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rulesOf } from './helpers/component-css.mjs';

// A linked toned card keeps its tone's ink on hover: no hover rule may reset the colour of a toned card.
const rules = rulesOf(readFileSync('components/marketing/FeatureCard.jsx', 'utf8'));
const hover = rules.filter((r) => /a\.ef-feature-card/.test(r.selector) && /:hover/.test(r.selector));

describe('FeatureCard hover ink', () => {
  it('no hover rule of a linked card sets a colour, so the card or tone ink stays', () => {
    expect(hover.length).toBeGreaterThan(0);
    for (const r of hover) expect(r.body, r.selector).not.toMatch(/(^|;)\s*color:/);
  });

  it('the card ink beats the :where(a:hover) link colour', () => {
    expect(readFileSync('tokens/base.css', 'utf8')).toMatch(/:where\(a:hover\)\{color:var\(--text-link-hover\)/);
    expect(rules.find((x) => x.selector === '.ef-feature-card').body).toMatch(/color:var\(--text-primary\)/);
  });

  it('every tone sets its own ink, which wins over the link colour', () => {
    for (const tone of ['peach', 'band', 'amber', 'cocoa', 'copper', 'sand', 'olive']) {
      const r = rules.find((x) => x.selector === `.ef-feature-card[data-tone="${tone}"]`);
      expect(r.body, tone).toMatch(new RegExp(`color:var\\(--tone-${tone}-on-fill\\)`));
    }
  });
});
