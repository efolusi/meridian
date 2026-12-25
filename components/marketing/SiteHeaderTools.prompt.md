# SiteHeaderTools

The tools of every Efolusi site header, in one order: the language button, the theme button, GitHub, an account action, the one primary action. `SiteHeader` draws it from its `tools`; use it alone only in a header that is not a `SiteHeader`, such as a docs site with its own bar.

- **Language**: a link styled as a boxed button, with a globe and the code of the language it switches to (`ID` on an English page, `EN` on an Indonesian one). Its tooltip is the language's full name in that language ("Bahasa Indonesia", "English"), and its accessible name is that name with the visible code after it ("Bahasa Indonesia (ID)"), so a voice user can say "click ID". It carries `lang` and `hreflang`. It is never a plain text link.
- **Theme**: a `ThemeToggle`, boxed, light or dark. Its accessible name and its tooltip name the action ("Switch to dark theme"). It needs no data and is always drawn. On a first visit it shows the device's setting (`prefers-color-scheme`) and follows it live, storing nothing, until the visitor presses it; from then on their choice holds.
- **GitHub**: an icon-only boxed link, the same size as the theme button, named "GitHub" with the tooltip "GitHub". Leave out `github` on a site without a repository.
- **Account**: an optional action such as Sign in, a large secondary `Button` link just before the primary. It does not depend on `github`: a site without a repository may still pass it.
- **Primary**: the site's one primary action, a large `Button` link.

Every control is 44px high (`--tap-min`) at any pointer and density; the theme and GitHub buttons are 44px square. Pass the words of `account` and `primary` from your own dictionary; `lang="id"` gives the theme button its Indonesian labels.

```jsx
<SiteHeaderTools
  lang="id"
  language={{ code: 'en', href: '/en/' }}
  github="https://github.com/efolusi/komando"
  account={{ label: 'Masuk', href: '/id/masuk' }}
  primary={{ label: 'Unduh', href: '/id/unduh' }}
/>
```

It holds no menu of its own: below 860px a `SiteHeader` moves these tools into its phone menu. A header of your own decides that itself.
