# LanguageSwitch

The language switch of every Efolusi site: one short code per language (ID, EN), each a link to the same page in that language.

Put it in the language slot of `SiteFooter`. The header does not take it: `SiteHeader` draws one language button from `tools.language` (`SiteHeaderTools`). It lives in the marketing group with the header and footer that hold it. Use it where a page can be read in more than one language.

Give every language its own `href` (the product knows the other URL; Meridian fetches and stores nothing). Each link carries `hreflang` and `lang` with the language's code, and an accessible name that starts with the visible code and then spells the language in itself, with no parentheses: `ID, Bahasa Indonesia`, `EN, English`, so a voice user can say "click ID". axe drops text in parentheses before its label-in-name check (WCAG 2.5.3), so a code in parentheses would leave the name without it. The language in use is marked `aria-current="true"` and is not a link: a link to the page you are on does nothing. Pass `name` for any code other than `en` and `id`.

Each target is 44px at a coarse pointer. At a fine pointer `size="md"` (default) is 36px (30px in compact density), as the `ThemeToggle` and the header menu button, and `size="sm"` is 28px (24px in compact density), never less than 24px. The focus ring comes from the library, and the only motion is the colour transition.

```jsx
<LanguageSwitch
  lang="id"
  current="id"
  languages={[
    { code: 'id', label: 'ID', href: '/id/docs', name: 'Bahasa Indonesia' },
    { code: 'en', label: 'EN', href: '/en/docs', name: 'English' },
  ]}
/>
```

It renders plain `<a>` elements, as `SiteFooter` does: a language change loads the page in the other language, so a full navigation is right. With Next.js, build each `href` from the locale route; `next/link` is not needed.

On a site without React, copy the markup: `<nav class="ef-language-switch" data-size="md" aria-label="Language"><ul class="ef-language-switch__list"><li><span class="ef-language-switch__item" role="link" aria-disabled="true" aria-current="true" lang="id" aria-label="ID, Bahasa Indonesia">ID</span></li><li><a class="ef-language-switch__item" href="/en/" hreflang="en" lang="en" aria-label="EN, English">EN</a></li></ul></nav>`.
