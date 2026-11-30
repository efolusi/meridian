import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// MD240: the Indonesian paragraphs MD223 moved out of five prompt files (site/guidance.id.json) are shown on the
// component page in Indonesian mode, like site/descriptions.id.json. scripts/check_site_guidance_id.mjs renders the
// page in Chromium; this reads the page source, so a missing fetch or a guard that drops the language test fails in vitest too.
const page = readFileSync('site/Components.dc.html', 'utf8');

describe('Components page: Indonesian guidance (MD240)', () => {
  it('fetches site/guidance.id.json next to descriptions.id.json', () => {
    expect(page).toMatch(/fetch\('\.\/guidance\.id\.json'/);
    expect(page).toMatch(/fetch\('\.\/descriptions\.id\.json'/);
  });

  it('renders the paragraphs in a block under the description', () => {
    const description = page.indexOf('{{ activeDesc }}');
    const block = page.indexOf('data-guidance-id');
    expect(description).toBeGreaterThan(-1);
    expect(block).toBeGreaterThan(description);
    expect(page).toMatch(/<sc-for list="\{\{ guidance \}\}"/);
  });

  it("builds the list only in Indonesian mode, from the component's own entry", () => {
    expect(page).toMatch(
      /const guidance = lang === 'id' && a \? \(\(this\.state\.guideId \|\| \{\}\)\[a\.name\] \|\| \[\]\)/,
    );
  });

  it('names every component of the file in the registry, so each one has a page', () => {
    const guidance = JSON.parse(readFileSync('site/guidance.id.json', 'utf8'));
    const registry = readFileSync('site/registry.js', 'utf8');
    const names = Object.keys(guidance);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(registry, name).toContain(`"name":"${name}"`);
  });
});
