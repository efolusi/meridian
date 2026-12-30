// The docs of @efolusi/meridian/lang say what languageCookie returns, and its client sample works on a region tag.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { languageCookie } from '../scripts/npm/lang.js';

describe('languageCookie docs', () => {
  it('call the result a cookie string for document.cookie, not a Set-Cookie value', () => {
    const types = readFileSync('scripts/npm/lang.d.ts', 'utf8');
    expect(types).not.toContain('A Set-Cookie value');
    expect(types).toContain('A cookie string to assign to `document.cookie`');
  });
  it('do not say the module writes the cookie', () => {
    expect(readFileSync('site/Docs.dc.html', 'utf8')).not.toContain('writes the cookie and the cache headers');
  });
  it('give a client sample that works on <html lang="en-US">', () => {
    const guide = readFileSync('guidelines/language.md', 'utf8');
    const line = guide.split('\n').find((l) => l.startsWith('document.cookie = languageCookie('));
    expect(line).toBeTruthy();
    const expr = line
      .slice('document.cookie = '.length)
      .replace(/;\s*\/\/.*$/, '')
      .replace(/;$/, '');
    const run = (lang) =>
      new Function('languageCookie', 'document', `return ${expr};`)(languageCookie, { documentElement: { lang } });
    expect(run('en-US')).toMatch(/^lang=en;/);
    expect(run('id')).toMatch(/^lang=id;/);
  });
});
