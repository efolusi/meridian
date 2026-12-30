# Language choice

Every site picks a reader's language the same way, in this order:

1. the `lang` cookie, when it holds a language the site offers;
2. the browser's `Accept-Language` (q-values honoured, primary subtag only, the first the site offers);
3. the country (`cf-ipcountry`, or `request.cf.country` in a Cloudflare Worker): `ID` gives `id`;
4. the fallback, `en`.

A language page remembers the choice on the reader's side: its script sets the cookie (one year, `Path=/`, `SameSite=Lax`, `Secure`) with `document.cookie = languageCookie(lang)`. The page's own answer never carries `Set-Cookie`, so it may be cached. Only the root picker reads the cookie, and its guessed redirect is a `307` that no cache keeps (`private, no-store`). The language switch is a plain link to the same page in the other language.

`@efolusi/meridian/lang` holds the rule. It has no React and no `"use client"`, so `chooseLanguage` runs in Next.js middleware, a Cloudflare Worker or any server that has the Fetch API `Request`, and `languageCookie` runs in the page's script too.

```js
import { chooseLanguage, languageCookie, guessRedirectHeaders } from '@efolusi/meridian/lang';

chooseLanguage(request);           // { lang: 'id', source: 'cookie' | 'browser' | 'country' | 'default' }
languageCookie('id');              // 'lang=id; Path=/; Max-Age=31536000; SameSite=Lax; Secure'
guessRedirectHeaders();            // { 'Cache-Control': 'private, no-store', Vary: 'Cookie, Accept-Language' }
```

Options: `chooseLanguage(request, { languages: ['en', 'id'], fallback: 'en', cookie: 'lang' })` and `languageCookie(lang, { cookie: 'lang', maxAge: 31536000 })`. A cookie or header value the site does not offer is ignored. `languageCookie` throws on anything but a two or three letter code, so a raw value never reaches the cookie.

## The addresses

Every site uses the same scheme: both languages carry a prefix.

| Address | Answer |
|---|---|
| `/en/<page>`, `/id/<page>` | the page, never redirected by visitor; no `Set-Cookie`, so it may be cached; its script sets the cookie of its language |
| `/` | the picker only: `307` to `/en` or `/id` by the rule above, with the guessed-redirect headers |
| `/<page>` without a prefix (an old English address) | `308` to `/en/<page>`, for good |

The language switch is a plain link to the same page under the other prefix.

```js
// middleware.js
import { NextResponse } from 'next/server';
import { chooseLanguage, guessRedirectHeaders } from '@efolusi/meridian/lang';

const LANGS = ['en', 'id'];

export function middleware(request) {
  const { pathname } = request.nextUrl;
  // A language page passes through untouched: no cookie is written here, so its answer may be cached.
  if (LANGS.includes(pathname.split('/')[1])) return NextResponse.next();
  const url = request.nextUrl.clone();
  if (pathname !== '/') {
    // An old English address without a prefix moves for good.
    url.pathname = `/en${pathname}`;
    return NextResponse.redirect(url, 308);
  }
  // The root picker is the only place that reads the cookie (then the browser language, the country, the fallback).
  const { lang } = chooseLanguage(request, { languages: LANGS });
  url.pathname = `/${lang}`;
  const res = NextResponse.redirect(url, 307);
  for (const [k, v] of Object.entries(guessRedirectHeaders())) res.headers.set(k, v);
  return res;
}

export const config = { matcher: ['/((?!_next|api|.*\\..*).*)'] };
```

Next.js 16 calls this file `proxy.js` and the function `proxy`; `middleware.js` still works there but is deprecated.

On every language page, a small script remembers the choice on the reader's side:

```js
// in the page's client code (for example a 'use client' component in the [lang] layout)
import { languageCookie } from '@efolusi/meridian/lang';

// <html lang> may carry a region (en-US): take the primary subtag, the only form languageCookie accepts.
document.cookie = languageCookie(document.documentElement.lang.split('-')[0].toLowerCase()); // 'en' or 'id'
```

## Canonical and hreflang

Each page names itself as canonical and both language versions, with the root as `x-default`. For `/id/pricing` on `example.com`:

```html
<link rel="canonical" href="https://example.com/id/pricing">
<link rel="alternate" hreflang="en" href="https://example.com/en/pricing">
<link rel="alternate" hreflang="id" href="https://example.com/id/pricing">
<link rel="alternate" hreflang="x-default" href="https://example.com/">
```

## Test it in the site

Each site's test covers the four steps (cookie, browser language, country, default), the two cache headers of the guessed redirect, the `308` of an address without a prefix, no `Set-Cookie` on a language page's answer, and the canonical and hreflang lines of a page in each language.
