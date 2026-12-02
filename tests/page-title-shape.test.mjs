import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The page-title rule is in guidelines/brand.md ("Page titles", pinned by md113-page-title-rule.test.mjs):
// the page first, the product last, ` · ` between them, never a pipe or a colon. This test reads every
// shipped page and fails on a title that breaks it. The share titles (og:title, twitter:title) must be the
// same text as the page's own <title>, so one page never has two shapes.
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const pages = [
  ...walk('blocks'),
  ...walk('showcases'),
  ...walk('starters'),
  ...walk('site').filter((f) => !f.startsWith(join('site', 'registry'))),
  'index.html',
]
  .filter((file) => file.endsWith('.html'))
  .map((file) => ({ file, text: readFileSync(file, 'utf8') }));

const tag = (text, re) => text.match(re)?.[1];

describe('page titles follow one shape', () => {
  it('reads the shipped pages', () => {
    expect(pages.length).toBeGreaterThan(50);
  });

  it('has no pipe or colon in a <title>, og:title or twitter:title', () => {
    const bad = [];
    for (const { file, text } of pages) {
      const titles = [
        tag(text, /<title>([^<]*)<\/title>/),
        tag(text, /<meta property="og:title" content="([^"]*)"/),
        tag(text, /<meta name="twitter:title" content="([^"]*)"/),
      ].filter((t) => t !== undefined);
      for (const t of titles) if (/\||:/.test(t)) bad.push(`${file}: ${t}`);
    }
    expect(bad).toEqual([]);
  });

  it('writes og:title and twitter:title as the same text as <title>', () => {
    const bad = [];
    for (const { file, text } of pages) {
      const title = tag(text, /<title>([^<]*)<\/title>/);
      for (const re of [
        /<meta property="og:title" content="([^"]*)"/,
        /<meta name="twitter:title" content="([^"]*)"/,
      ]) {
        const share = tag(text, re);
        if (share !== undefined && share !== title) bad.push(`${file}: <title> "${title}" vs "${share}"`);
      }
    }
    expect(bad).toEqual([]);
  });
});
