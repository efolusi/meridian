// Every address llms.txt and llms-full.txt list must answer on the site: a file the deploy publishes, never a bare folder
// (a static host answers a folder with 404) and never a repository file the deploy leaves out.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PUBLIC_PATHS } from '../scripts/build_worker_assets.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
// llms.txt is a list of addresses; llms-full.txt ends with one (its section "More").
const listed = [read('llms.txt'), read('llms-full.txt').split('\n## More\n').pop()]
  .flatMap((t) => t.split('\n'))
  .filter((l) => l.startsWith('- '));

// Site paths in the list lines: a token that starts with one slash, up to a space, comma, colon, semicolon or bracket.
const addresses = [...new Set(listed.flatMap((l) => [...l.matchAll(/(?<![\w:/.])\/[\w./<>-]*/g)].map((m) => m[0])))];

describe('llms.txt addresses', () => {
  it('finds the addresses it checks', () => {
    expect(addresses.length).toBeGreaterThan(10);
  });

  for (const a of addresses) {
    if (a.includes('<')) continue; // a pattern such as /components/<group>/, not an address
    it(`${a} answers on the site`, () => {
      const rel = a.slice(1).replace(/\/$/, '');
      const top = rel.split('/')[0];
      if (a.endsWith('/')) {
        // A folder is named only as the place of the files beside it, and only when the line also names a file in it.
        const line = listed.find((l) => l.includes(a));
        expect(line, `${a} is a folder: name a file in it`).toMatch(
          new RegExp(`${a.replace(/[/.]/g, '\\$&')}[\\w-]+\\.\\w+`),
        );
        return;
      }
      expect(PUBLIC_PATHS, `${a} is not published by the deploy`).toContain(top);
      const file = path.join(ROOT, rel);
      expect(fs.existsSync(file) && fs.statSync(file).isFile(), `${a} is not a file`).toBe(true);
    });
  }

  it('gives a file the deploy leaves out by its GitHub address', () => {
    for (const name of ['DESIGN.md', 'STYLEGUIDE.md', 'SUPPORT.md']) {
      for (const l of listed) {
        if (!l.includes(name)) continue;
        expect(l, `${name} is not on the site`).toContain(`https://github.com/efolusi/meridian/blob/main/${name}`);
        expect(l.startsWith(`- ${name}`), `${name} reads as a site path`).toBe(false);
      }
    }
  });
});
