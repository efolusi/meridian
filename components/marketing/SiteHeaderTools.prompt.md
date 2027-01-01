# SiteHeaderTools

The tools of every Efolusi site header, in one order: the language button, the theme button, GitHub, an account action, the one primary action. `SiteHeader` draws it from its `tools`; use it alone only in a header that is not a `SiteHeader`, such as a docs site with its own bar.

- **Language**: a link styled as a boxed button, with a globe and the code of the language it switches to (`ID` on an English page, `EN` on an Indonesian one). Its tooltip is the language's full name in that language ("Bahasa Indonesia", "English"), and its accessible name is the visible code, then that name, with no parentheses ("ID, Bahasa Indonesia"), so a voice user can say "click ID". Do not put the code in parentheses: axe drops text in parentheses before its label-in-name check (WCAG 2.5.3), so the name would no longer hold the visible code. It carries `lang` and `hreflang`. It is never a plain text link.
- **Theme**: a `ThemeToggle`, boxed, light or dark. Its icon is the theme a press switches to (a moon on a light page, a sun on a dark one), and its accessible name and its tooltip name that action ("Switch to dark theme"); it is right in the first painted frame and with script off. It needs no data and is always drawn. On a first visit it shows the device's setting (`prefers-color-scheme`) and follows it live, storing nothing, until the visitor presses it; from then on their choice holds.
- **GitHub**: an icon-only boxed link, the same size as the theme button, with the tooltip "GitHub". It opens a new tab, so its name is "GitHub (opens in a new tab)". Leave out `github` on a site without a repository.
- **Account**: an optional action such as Sign in, a large secondary `Button` link just before the primary, sized to its content with the `--radius-md` corner. `account.icon` draws an icon before its label (`icon: 'log-in'`); without it there is none. It does not depend on `github`: a site without a repository may still pass it.
- **Primary**: the site's one primary action, its download: a large filled `Button` link with a 20px download icon before the label ("Download" / "Unduh") and 16px side padding, with the `--radius-md` corner (16px) as the header standard says. `primary.icon` names another icon (`icon: 'code'`), or `null` draws none; the accessible name stays the label.

Every control is 44px high (`--tap-min`) at any pointer and density, 8px apart, with a 1px `--border-control` edge; the theme and GitHub buttons are 44px square. The language, theme and GitHub tooltips show on hover and on keyboard focus, and take no room while hidden. Escape hides a shown tooltip without moving focus; the next hover or focus shows it again (WCAG 1.4.13). A long action label wraps inside its button. Pass the words of `account` and `primary` from your own dictionary; `lang="id"` gives the theme button its Indonesian labels.

```jsx
<SiteHeaderTools
  lang="id"
  language={{ code: 'en', href: '/en/' }}
  github="https://github.com/efolusi/komando"
  account={{ label: 'Masuk', href: '/id/masuk' }}
  primary={{ label: 'Unduh', href: '/id/unduh' }}
/>
```

It holds no menu of its own: at its fold (859px, or its `fold`) and below, a `SiteHeader` moves these tools into its phone menu. A header of your own decides that itself.
