import { describe, expect, it } from 'vitest';
import { chooseLanguage, languageCookie, guessRedirectHeaders } from '../scripts/npm/lang.js';

const req = (headers = {}, cf) => {
  const r = new Request('https://example.com/', { headers });
  if (cf) Object.defineProperty(r, 'cf', { value: cf });
  return r;
};

describe('chooseLanguage', () => {
  it('takes a valid cookie first', () => {
    expect(chooseLanguage(req({ cookie: 'a=1; lang=id', 'accept-language': 'en', 'cf-ipcountry': 'US' }))).toEqual({
      lang: 'id',
      source: 'cookie',
    });
  });
  it('ignores an unknown cookie value and falls to the browser', () => {
    expect(chooseLanguage(req({ cookie: 'lang=fr', 'accept-language': 'id-ID' }))).toEqual({
      lang: 'id',
      source: 'browser',
    });
    expect(chooseLanguage(req({ cookie: 'lang=id%3B%20x' })).source).toBe('default');
  });
  it('honours a custom cookie name', () => {
    expect(chooseLanguage(req({ cookie: 'lang=en; site_lang=id' }), { cookie: 'site_lang' }).lang).toBe('id');
  });
  it('orders Accept-Language by q-value and uses the primary subtag', () => {
    expect(chooseLanguage(req({ 'accept-language': 'fr;q=1, en;q=0.5, id-ID;q=0.8' }))).toEqual({
      lang: 'id',
      source: 'browser',
    });
    expect(chooseLanguage(req({ 'accept-language': 'EN-gb, id;q=0.9' })).lang).toBe('en');
    expect(chooseLanguage(req({ 'accept-language': 'id;q=0, en;q=0.1' })).lang).toBe('en');
  });
  it('skips malformed Accept-Language entries', () => {
    expect(chooseLanguage(req({ 'accept-language': ';;,id;q=abc, *, 12, en;q=2' }), { fallback: 'id' })).toEqual({
      lang: 'id',
      source: 'default',
    });
    expect(chooseLanguage(req({ 'accept-language': 'x'.repeat(5000), 'cf-ipcountry': 'ID' })).source).toBe('country');
  });
  it('uses the country from the header', () => {
    expect(chooseLanguage(req({ 'accept-language': 'fr', 'cf-ipcountry': 'ID' }))).toEqual({
      lang: 'id',
      source: 'country',
    });
    expect(chooseLanguage(req({ 'cf-ipcountry': 'id' })).source).toBe('country');
  });
  it('uses the country from request.cf', () => {
    expect(chooseLanguage(req({}, { country: 'ID' }))).toEqual({ lang: 'id', source: 'country' });
  });
  it('does not pick id by country when id is not offered', () => {
    expect(chooseLanguage(req({ 'cf-ipcountry': 'ID' }), { languages: ['en'] })).toEqual({
      lang: 'en',
      source: 'default',
    });
  });
  it('falls back to the default', () => {
    expect(chooseLanguage(req({ 'cf-ipcountry': 'US' }))).toEqual({ lang: 'en', source: 'default' });
    expect(chooseLanguage(req())).toEqual({ lang: 'en', source: 'default' });
  });
  it('works with a plain headers object and a missing request', () => {
    expect(chooseLanguage({ headers: { cookie: 'lang=id' } }).lang).toBe('id');
    expect(chooseLanguage(undefined)).toEqual({ lang: 'en', source: 'default' });
  });
  it('rejects a fallback outside the languages', () => {
    expect(() => chooseLanguage(req(), { fallback: 'fr' })).toThrow(TypeError);
  });
});

describe('languageCookie', () => {
  it('writes the cookie for a year', () => {
    expect(languageCookie('id')).toBe('lang=id; Path=/; Max-Age=31536000; SameSite=Lax; Secure');
    expect(languageCookie('en', { cookie: 'site_lang', maxAge: 60 })).toBe(
      'site_lang=en; Path=/; Max-Age=60; SameSite=Lax; Secure',
    );
  });
  it('refuses anything that is not a language tag or a safe name', () => {
    for (const bad of ['id; Domain=evil', 'fr-FR-x', '', 'i\r\nd', undefined])
      expect(() => languageCookie(bad)).toThrow(TypeError);
    expect(() => languageCookie('id', { cookie: 'a=b' })).toThrow(TypeError);
    expect(() => languageCookie('id', { maxAge: -1 })).toThrow(TypeError);
  });
});

describe('guessRedirectHeaders', () => {
  it('keeps a guessed redirect out of shared caches', () => {
    expect(guessRedirectHeaders()).toEqual({ 'Cache-Control': 'private, no-store', Vary: 'Cookie, Accept-Language' });
    guessRedirectHeaders().Vary = 'x';
    expect(guessRedirectHeaders().Vary).toBe('Cookie, Accept-Language');
  });
});

describe('plain header objects', () => {
  it('reads header names in any case', () => {
    expect(chooseLanguage({ headers: { Cookie: 'lang=id' } }).lang).toBe('id');
  });
});

describe('the case measured on efolusi.com, 2026-12-27', () => {
  it('an English browser in Indonesia, no cookie, gets English, not the country guess', () => {
    const r = req({ 'accept-language': 'en-US,en;q=0.9', 'cf-ipcountry': 'ID' });
    expect(chooseLanguage(r)).toEqual({ lang: 'en', source: 'browser' });
    expect(guessRedirectHeaders()['Cache-Control']).toBe('private, no-store');
  });
});
