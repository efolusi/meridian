// A style attribute of a docs page names the token when a text, weight or tracking token has that exact value.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tokens = JSON.parse(readFileSync('tokens.json', 'utf8'));
const byValue = (group) =>
  new Map(
    Object.entries(tokens[group])
      .filter(([, token]) => '$value' in token && token.$type !== 'color')
      .map(([name, token]) => [String(token.$value), `--${group}-${name}`]),
  );
const TOKENS = {
  'font-size': byValue('text'),
  'font-weight': byValue('weight'),
  'letter-spacing': byValue('tracking'),
};

/** `property:value -> token` for each declaration of the template that repeats a token's value. */
function repeated(html) {
  const template = html.split('<script type="text/x-dc"')[0];
  return [...template.matchAll(/ style(?:-hover)?="([^"]*)"/g)]
    .flatMap((m) => m[1].split(';'))
    .map((declaration) => declaration.split(':'))
    .filter(([property, value]) => TOKENS[property]?.has(value))
    .map(([property, value]) => `${property}:${value} -> ${TOKENS[property].get(value)}`);
}

describe('inline values of the docs pages', () => {
  it('finds a repeated value', () => {
    expect(repeated('<p style="font-size:13px;font-weight:600;line-height:1.6"><b style="font-size:14.5px">')).toEqual([
      'font-size:13px -> --text-sm',
      'font-weight:600 -> --weight-semibold',
    ]);
  });
  it.each(readdirSync('site').filter((f) => f.endsWith('.dc.html')))('%s repeats no token value', (page) => {
    expect(repeated(readFileSync(`site/${page}`, 'utf8'))).toEqual([]);
  });
});
