import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The inks of the starters, showcases, blocks and site pages. scripts/check_contrast.py measures token pairs; it does not see which
// pair a page draws. These hold the pages to the pairs it measures.
const files = execFileSync('git', ['ls-files', '-z', 'starters', 'showcases', 'blocks', 'site', 'components'], {
  encoding: 'utf8',
})
  .split('\0')
  .filter((f) => /\.(?:html|jsx|css)$/.test(f) && !f.startsWith('site/registry') && !f.startsWith('site/vendor'));
const text = (file) => readFileSync(file, 'utf8');

describe('the ink on the dark brand panel', () => {
  it('scans the starters that draw one', () => {
    const drawn = files.filter((f) => f.startsWith('starters/') && text(f).includes('background:var(--brand-950)'));
    expect(drawn).toEqual(
      expect.arrayContaining(['starters/auth-page/AuthPage.dc.html', 'starters/marketing-page/MarketingPage.dc.html']),
    );
  });

  // --brand-950 is dark in both themes; --text-on-brand-muted is dark ink in light (1.02:1 there). It belongs on --surface-brand.
  it('is never --text-on-brand-muted: a file that uses that ink draws --surface-brand', () => {
    const wrong = files.filter(
      (f) => text(f).includes('var(--text-on-brand-muted)') && !text(f).includes('var(--surface-brand)'),
    );
    expect(wrong).toEqual([]);
  });
});

describe('accent-coloured words', () => {
  it('read a token that follows the theme, not --brand-700 (2.48:1 on the dark page)', () => {
    const word = /(?<![\w-])color: ?(?:'|[^;,'"}]*\? ')?var\(--brand-700\)/;
    // FileTypeIcon's `color` is the fill of its label, a fixed dark one, not an ink. The dark Toast is a light panel: its ink is dark.
    const fixed = ['components/files/FileTypeIcon.jsx', 'components/feedback/Toast.jsx'];
    const wrong = files.filter((f) => !fixed.includes(f) && word.test(text(f)));
    expect(wrong).toEqual([]);
  });

  it('have one token: --accent-word is gone', () => {
    expect(text('tokens/base.css')).not.toContain('--accent-word');
    expect(text('guidelines/theming.md')).toContain('`--accent-text` colours an accent-coloured word');
    expect(text('guidelines/theming.md')).not.toContain('--accent-word');
  });
});

describe('display tracking', () => {
  it('is the token in every component: no literal -0.02em', () => {
    const literal = files.filter((f) => /^components\/.+\.jsx$/.test(f) && text(f).includes('-0.02em'));
    expect(literal).toEqual([]);
  });

  it('is the value brand.md names', () => {
    const value = /--tracking-display:\s*([^;]+);/.exec(text('tokens/typography.css'))[1];
    const brand = text('guidelines/brand.md');
    expect(brand).toContain(`\`--tracking-display\` (${value})`);
    expect(brand).not.toContain('-0.02em');
  });
});
