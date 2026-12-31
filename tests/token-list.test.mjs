// guidelines/tokens.md is written from tokens.json; every name and value on it is one the stylesheets declare.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssName, renderTokenList, tokens } from '../scripts/build_token_list.mjs';

const read = (path) => readFileSync(path, 'utf8');
const tree = JSON.parse(read('tokens.json'));
const page = read('guidelines/tokens.md');
const css = ['colors', 'typography', 'spacing', 'effects'].map((name) => read(`tokens/${name}.css`)).join('\n');

describe('the token list', () => {
  it('is what tokens.json gives', () => {
    expect(page).toBe(renderTokenList(tree, JSON.parse(read('tokens/design-tokens.lock.json')).ref));
  });

  it('has one row per token, under names the stylesheets declare', () => {
    const rows = [...page.matchAll(/^\| `(--[\w-]+)` \|/gm)].map((m) => m[1]);
    expect(rows).toHaveLength(tokens(tree).length);
    expect(new Set(rows).size).toBe(rows.length);
    expect(rows.filter((name) => !css.includes(`${name}: `))).toEqual([]);
  });

  it('prints the values the stylesheets declare, light and dark', () => {
    expect(page).toContain('| `--radius-md` | `16px` |');
    expect(css).toContain('--radius-md: 16px;');
    const row = page.split('\n').find((line) => line.startsWith('| `--surface-page` |'));
    const [, , light, dark] = row.split('|').map((x) => x.trim().replaceAll('`', ''));
    expect(css.toLowerCase()).toContain(`--surface-page: ${light};`);
    expect(css.toLowerCase()).toContain(`--surface-page: ${dark};`);
    expect(dark).not.toBe(light);
  });

  it('names a token whose last part is _ after its group', () => {
    expect(cssName(['accent', '_'])).toBe('--accent');
    expect(cssName(['space', '0-5'])).toBe('--space-0-5');
  });
});
