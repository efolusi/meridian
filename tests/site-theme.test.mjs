import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// meridian.efolusi.com uses the shipped plain scripts (browser/), the same ones other
// Efolusi sites load, so the docs site is their first user (MD03, MD14).
const pages = readdirSync('site').filter((f) => f.endsWith('.dc.html'));

describe('docs site theme', () => {
  it('loads theme-init.js first in every page head, then the marketing module', () => {
    for (const page of pages) {
      const src = readFileSync(`site/${page}`, 'utf8');
      expect(src, page).toMatch(/<head>\n<script src="\.\.\/browser\/theme-init\.js"><\/script>\n<script type="module" src="\.\.\/browser\/marketing\.js"><\/script>/);
    }
  });

  it('draws its header tools with the shared SiteHeaderTools and keeps no theme logic of its own', () => {
    const tools = readFileSync('site/HeaderTools.jsx', 'utf8');
    expect(tools).toMatch(/SiteHeaderTools/);
    for (const page of pages) {
      const src = readFileSync(`site/${page}`, 'utf8');
      expect(src, page).toContain('<x-import component="HeaderTools" from="./HeaderTools.jsx"');
      expect(src, page).not.toMatch(/class="site-(theme|lang|gh)/);
      expect(src, page).not.toMatch(/EfSiteTheme|efolusi-site-theme|toggleTheme/);
    }
  });
});
