import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Audit, 1.26.0: amber (light) and band (dark) fills sit near the page colour, so the
// card's edge is the hairline. Every tone keeps it.
const src = readFileSync('components/marketing/FeatureCard.jsx', 'utf8');
const css = src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));

describe('FeatureCard hairline', () => {
  it('draws a 1px --border-default edge on every card', () => {
    const base = rules.find((r) => r.sel === '.ef-feature-card');
    expect(base.body).toContain('border:1px solid var(--border-default)');
  });

  it('never removes the edge, and recolours it only to a card tone\'s own outline token', () => {
    for (const tone of ['peach', 'band', 'amber', 'cocoa', 'copper', 'sand', 'olive']) {
      expect(css, tone).toContain(`.ef-feature-card[data-tone="${tone}"]`);
    }
    // A rule on a part inside the card (a Badge it holds) draws that part's edge, not the card's.
    const onCard = (sel) => sel.split(/[\s>+~]+/).pop().includes('.ef-feature-card');
    const touching = rules.filter((r) => r.sel.includes('.ef-feature-card') && r.sel !== '.ef-feature-card' && onCard(r.sel) && /(^|;)\s*border(-color|-width|-style)?\s*:/.test(r.body));
    expect(touching.map((r) => r.sel)).toEqual(['cocoa', 'copper', 'sand', 'olive'].map((t) => `.ef-feature-card[data-tone="${t}"]`));
    for (const r of touching) {
      const tone = r.sel.match(/data-tone="(\w+)"/)[1];
      expect(r.body.match(/border[^;]*/g)).toEqual([`border-color:var(--tone-${tone}-outline)`]);
    }
  });

  it('the card tones come from their tokens, never from an alias of another tone', () => {
    expect(src).toMatch(/const CARD_TONES = \['cocoa', 'copper', 'sand', 'olive'\];/);
    expect(src).not.toMatch(/tone === 'cocoa' \? 'band'/);
    expect(readFileSync('components/marketing/FeatureCard.d.ts', 'utf8')).toMatch(/tone\?: 'default' \| 'peach' \| 'band' \| 'amber' \| 'cocoa' \| 'copper' \| 'sand' \| 'olive';/);
  });
});
