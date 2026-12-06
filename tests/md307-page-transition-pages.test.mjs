import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// MD307: one page-transition number. The docs pages and the starters used to carry their own copy of the rule (the docs pages
// at --dur-fast, the starters at --dur-base with a reduced-motion `animation: none`), next to the library's (MD300). The pages
// now carry only the opt-in line, `@view-transition { navigation: auto }`, which has to be in the page itself; the duration and
// the curve come from the token in tokens/base.css, --dur-base on --ease-enter, for every page.
const files = execFileSync('git', ['ls-files', 'site', 'starters'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f.endsWith('.html'));
const pages = files.filter((f) => readFileSync(f, 'utf8').includes('@view-transition'));
const flat = (s) => s.replace(/\s/g, '');
const styleOf = (file) => /<style>([^<]*)<\/style>/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';

describe('the pages that opt in to the page transition', () => {
  it('are the 8 docs pages and the 19 starters', () => {
    expect(pages.filter((f) => f.startsWith('site/')).length).toBe(8);
    expect(pages.filter((f) => f.startsWith('starters/')).length).toBe(19);
  });

  for (const file of pages) {
    it(`${file} opts in and writes no view-transition rule of its own`, () => {
      const style = flat(styleOf(file));
      expect(style.startsWith('@view-transition{navigation:auto}')).toBe(true);
      expect(style).not.toContain('::view-transition');
      expect(style).not.toMatch(/animation:none/);
    });
  }

  it('write no literal duration or curve for the transition anywhere in the page', () => {
    for (const file of pages) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(/view-transition[^{}]*\{[^}]*(\d(ms|s)\b|cubic-bezier)/);
    }
  });
});

describe('the library owns the number', () => {
  const base = flat(readFileSync('tokens/base.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));

  it('sets the groups and the root snapshots to --dur-base on --ease-enter, under no-preference', () => {
    expect(base).toContain(
      '@media(prefers-reduced-motion:no-preference){::view-transition-group(*),::view-transition-old(root),::view-transition-new(root){animation-duration:var(--dur-base);animation-timing-function:var(--ease-enter)}}',
    );
  });

  it('keeps the reduced-motion fade the pages must not undo', () => {
    expect(base).toContain(
      '::view-transition-old(*),::view-transition-new(*){animation-duration:var(--dur-fast)!important',
    );
  });
});
