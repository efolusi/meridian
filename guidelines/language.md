# Language choice

Every site picks a reader's language the same way, in this order:

1. the `lang` cookie, when it holds a language the site offers;
2. the browser's `Accept-Language` (q-values honoured, primary subtag only, the first the site offers);
3. the country (`cf-ipcountry`, or `request.cf.country` in a Cloudflare Worker): `ID` gives `id`;
4. the fallback, `en`.

Opening a page in a language writes the cookie (one year, `Path=/`, `SameSite=Lax`, `Secure`). The language switch is a plain link to the same page in the other language. A guessed redirect is a `307` that no shared cache keeps.

`@efolusi/meridian/lang` holds the rule. It has no React and no `"use client"`, so it runs in Next.js middleware, a Cloudflare Worker or any server that has the Fetch API `Request`.

```js
import { chooseLanguage, languageCookie, guessRedirectHeaders } from '@efolusi/meridian/lang';

chooseLanguage(request);           // { lang: 'id', source: 'cookie' | 'browser' | 'country' | 'default' }
languageCookie('id');              // 'lang=id; Path=/; Max-Age=31536000; SameSite=Lax; Secure'
guessRedirectHeaders();            // { 'Cache-Control': 'private, no-store', Vary: 'Cookie, Accept-Language' }
```

Options: `chooseLanguage(request, { languages: ['en', 'id'], fallback: 'en', cookie: 'lang' })` and `languageCookie(lang, { cookie: 'lang', maxAge: 31536000 })`. A cookie or header value the site does not offer is ignored. `languageCookie` throws on anything but a two or three letter code, so a raw header never reaches `Set-Cookie`.

## Pattern A: English at `/`

English pages live at `/`, Indonesian at `/id`. Only a reader whose choice is `id` is sent to `/id`; `/en/*` moves for good to `/*` and stores `en`, so the language switch to English links to `/en/<page>`: a plain link to `/<page>` would send a reader whose cookie says `id` straight back.

```js
// middleware.js
import { NextResponse } from 'next/server';
import { chooseLanguage, languageCookie, guessRedirectHeaders } from '@efolusi/meridian/lang';

export function middleware(request) {
  const { pathname } = request.nextUrl;
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || '/';
    // The switch to English links to /en/<page>: this answer stores the choice, so / stops sending the reader to /id.
    const res = NextResponse.redirect(url, 308);
    // A 308 without cache headers is cached for good; the browser would then skip this answer and never store en again.
    res.headers.set('Cache-Control', 'private, no-store');
    res.headers.append('Set-Cookie', languageCookie('en'));
    return res;
  }
  if (pathname === '/id' || pathname.startsWith('/id/')) {
    const res = NextResponse.next();
    res.headers.append('Set-Cookie', languageCookie('id'));
    return res;
  }
  const { lang, source } = chooseLanguage(request);
  if (lang === 'id') {
    const url = request.nextUrl.clone();
    url.pathname = pathname === '/' ? '/id' : `/id${pathname}`;
    const res = NextResponse.redirect(url, 307);
    for (const [k, v] of Object.entries(guessRedirectHeaders())) res.headers.set(k, v);
    return res;
  }
  const res = NextResponse.next();
  // The English page at / depends on the cookie and the browser language: keep a shared cache from serving it to an id reader.
  res.headers.set('Vary', 'Cookie, Accept-Language');
  res.headers.set('Cache-Control', 'private, no-cache');
  if (source !== 'cookie') res.headers.append('Set-Cookie', languageCookie('en'));
  return res;
}

export const config = { matcher: ['/((?!_next|api|.*\\..*).*)'] };
```

Next.js 16 calls this file `proxy.js` and the function `proxy`; `middleware.js` still works there but is deprecated.

## Pattern B: `/en` and `/id`

Both languages carry a prefix. `/` and any page without one go `307` to the chosen language; a prefixed page writes the cookie.

```js
// middleware.js
import { NextResponse } from 'next/server';
import { chooseLanguage, languageCookie, guessRedirectHeaders } from '@efolusi/meridian/lang';

const LANGS = ['en', 'id'];

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const first = pathname.split('/')[1];
  if (LANGS.includes(first)) {
    const res = NextResponse.next();
    res.headers.append('Set-Cookie', languageCookie(first));
    return res;
  }
  const { lang } = chooseLanguage(request, { languages: LANGS });
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${pathname === '/' ? '' : pathname}`;
  const res = NextResponse.redirect(url, 307);
  for (const [k, v] of Object.entries(guessRedirectHeaders())) res.headers.set(k, v);
  return res;
}

export const config = { matcher: ['/((?!_next|api|.*\\..*).*)'] };
```

## Test it in the site

Each site's test covers the four steps (cookie, browser language, country, default) and the two cache headers of the guessed redirect.
