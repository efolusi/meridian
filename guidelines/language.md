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

## The addresses

Every site uses the same scheme: both languages carry a prefix.

| Address | Answer |
|---|---|
| `/en/<page>`, `/id/<page>` | the page, never redirected by visitor; it writes the cookie of its language |
| `/` | the picker only: `307` to `/en` or `/id` by the rule above, with the guessed-redirect headers |
| `/<page>` without a prefix (an old English address) | `308` to `/en/<page>`, for good |

The language switch is a plain link to the same page under the other prefix.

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
  const url = request.nextUrl.clone();
  if (pathname !== '/') {
    // An old English address without a prefix moves for good.
    url.pathname = `/en${pathname}`;
    return NextResponse.redirect(url, 308);
  }
  const { lang } = chooseLanguage(request, { languages: LANGS });
  url.pathname = `/${lang}`;
  const res = NextResponse.redirect(url, 307);
  for (const [k, v] of Object.entries(guessRedirectHeaders())) res.headers.set(k, v);
  return res;
}

export const config = { matcher: ['/((?!_next|api|.*\\..*).*)'] };
```

Next.js 16 calls this file `proxy.js` and the function `proxy`; `middleware.js` still works there but is deprecated.

## Canonical and hreflang

Each page names itself as canonical and both language versions, with the root as `x-default`. For `/id/pricing` on `example.com`:

```html
<link rel="canonical" href="https://example.com/id/pricing">
<link rel="alternate" hreflang="en" href="https://example.com/en/pricing">
<link rel="alternate" hreflang="id" href="https://example.com/id/pricing">
<link rel="alternate" hreflang="x-default" href="https://example.com/">
```

## Test it in the site

Each site's test covers the four steps (cookie, browser language, country, default), the two cache headers of the guessed redirect, the `308` of an address without a prefix, and the canonical and hreflang lines of a page in each language.
