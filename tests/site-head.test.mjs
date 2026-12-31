// @vitest-environment jsdom
// Each docs page names its own address and both languages; the Indonesian address (?lang=id) names itself.
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pages = readdirSync('site').filter((f) => f.endsWith('.dc.html'));
const head = (page) => readFileSync(`site/${page}`, 'utf8').split('</head>')[0];
const address = (page) => `https://meridian.efolusi.com/site/${page}`;

describe('docs page addresses', () => {
  it.each(pages)('%s: canonical and hreflang', (page) => {
    const url = address(page);
    expect([...head(page).matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1])).toEqual([url]);
    const languages = head(page).matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g);
    expect(Object.fromEntries([...languages].map((m) => [m[1], m[2]]))).toEqual({
      en: url,
      id: `${url}?lang=id`,
      'x-default': url,
    });
  });
});

describe('the canonical of the language that was asked for', () => {
  // i18n.js re-applies the texts on timers that would outlive this file's document.
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    window.history.replaceState(null, '', window.location.pathname);
    document.head.innerHTML = '';
    localStorage.clear();
  });
  const canonicalAt = (search) => {
    document.head.innerHTML = head('Docs.dc.html')
      .match(/<link rel="(?:canonical|alternate)"[^>]+>/g)
      .join('');
    window.history.replaceState(null, '', window.location.pathname + search);
    new Function(readFileSync('site/i18n.js', 'utf8'))();
    return document.querySelector('link[rel="canonical"]').getAttribute('href');
  };

  it('is the Indonesian address on ?lang=id', () => {
    expect(canonicalAt('?lang=id')).toBe(`${address('Docs.dc.html')}?lang=id`);
  });
  it('is the plain address without a language and on ?lang=en', () => {
    expect(canonicalAt('')).toBe(address('Docs.dc.html'));
    expect(canonicalAt('?lang=en')).toBe(address('Docs.dc.html'));
  });
});
