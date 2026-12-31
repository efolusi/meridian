import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Lists that repeat what a script or a page already says. Each is compared with its one source.
const read = (file) => readFileSync(file, 'utf8');

describe('the table "Generated versus authored" in ARCHITECTURE.md', () => {
  const section = read('ARCHITECTURE.md').split('## Generated versus authored')[1].split('\n\nEverything else')[0];
  const rows = section
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .map((line) => line.split('|').map((cell) => cell.trim()));
  const inTicks = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const gate = read('scripts/check_all.mjs');
  const generated = [...gate.match(/const GENERATED_PATHS = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

  it('names every generated path of check_all.mjs, the manifest, and nothing else', () => {
    expect(generated.length).toBeGreaterThan(15);
    expect(rows.flatMap((row) => inTicks(row[1])).sort()).toEqual([...generated, '_ds_manifest.json'].sort());
  });

  it('names a script that check_all.mjs runs for each of them', () => {
    for (const [, paths, writers] of rows) {
      const scripts = inTicks(writers).filter((name) => name.startsWith('scripts/'));
      expect(scripts.length, paths).toBeGreaterThan(0);
      for (const script of scripts) expect(gate, `${paths}: ${script}`).toContain(script.split(' ')[0]);
    }
  });
});

describe('the card and stylesheet lists of _ds_manifest.json', () => {
  const manifest = JSON.parse(read('_ds_manifest.json'));

  it('cards holds every page with a card marker, with the text of its marker', () => {
    const marked = execFileSync('git', ['grep', '-l', '<!-- @dsCard', '--', '*.html'], { encoding: 'utf8' })
      .trim()
      .split('\n');
    expect(manifest.cards.map((card) => card.path).sort()).toEqual(marked.sort());
    for (const card of manifest.cards) {
      const marker = read(card.path).match(/<!-- @dsCard[^\n]*/)[0];
      for (const key of ['group', 'viewport', 'subtitle', 'name']) expect(marker, card.path).toContain(card[key]);
    }
  });

  it('globalCssPaths holds what styles.css imports, in order, then styles.css', () => {
    const imports = [...read('styles.css').matchAll(/^@import "\.\/([^"]+)";/gm)].map((m) => m[1]);
    expect(manifest.globalCssPaths).toEqual([...imports, 'styles.css']);
  });
});
