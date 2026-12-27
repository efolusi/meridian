# SiteHeader

The header of every Efolusi product page. It brings the skip link, the brand, the primary links, the header tools (`tools`) and a phone menu at the fold (860px by default) and below.

`tools` is data, not markup, so every site draws the same controls in the same order at the same size: a boxed language button (a globe and the code of the language it switches to, ID or EN; the language's full name is its tooltip and, with the code after it, its accessible name), a boxed theme button (its icon is the theme a press switches to, a moon on a light page and a sun on a dark one, and its name and tooltip say that action, such as "Switch to dark theme"; both faces are in the markup and CSS on `<html data-theme>` shows the right one, so it is right in the first painted frame and with script off), GitHub as an icon-only boxed button (name and tooltip "GitHub"), an optional account action such as Sign in (a secondary button), then the site's one primary action. Each control is 44px high with a 1px `--border-control` edge; the language, theme and GitHub tooltips show on hover and on keyboard focus. The theme button is always there; leave out `language` on a site in one language, `github` on a site without a repository and `account` on a site without accounts; `account` does not need `github`. On a first visit the theme button follows the device's setting (`prefers-color-scheme`) until the visitor presses it. The bar is 76px high above the fold (the 44px tools with 16px above and below) and 60px below it. The wordmark stands 32px clear of the links beside it.

Below the fold (860px and below, or `fold={900}`: pass the widest width where your open bar, in its longer language, keeps its gaps on one row. Meridian has the folds 860 and 900 in its static stylesheet, so a strict `style-src` holds; another value falls back to 860 with a warning) the bar holds the brand and the menu button. The open menu lies over the page under the bar and moves nothing: a scrim (`--overlay-scrim`) dims the page below it, the page behind it does not scroll and keeps its scroll position, and a tap on the scrim, Escape, the close button (the menu button, named "Open menu", turns into an X named "Close menu"; `aria-expanded` follows) or choosing a link closes it. Focus goes into the menu when it opens and back to the menu button when it closes. The menu is a navigation named "Menu" (`labels.panel`), not a dialog: Tab can leave it, and tabbing into the page closes it.

The menu shows, top to bottom: the `links` as plain rows at least 52px high, 17px text, a divider under each, the current page in semibold (`aria-current`) with no bar or ground; the primary action as a full-width large button, and the account action under it, also full width; then the language, theme and GitHub buttons in one row, the same boxed buttons as in the bar. The two actions are stacked, not side by side: at 320px two labels such as "Hubungi kami" and "Masuk" do not share a row at the 44px minimum without wrapping, and the primary comes first in reading order, as it is the main action. The theme button keeps the menu open; the language button, GitHub and the two actions close it. Set `lang="id"` for the Indonesian labels; `labels` overrides `menu`, `close`, `skip`, `nav`, `panel` and `on`. A link that leaves the site passes `offsite: 'GitHub'`: its text stays and its name becomes "Docs, on GitHub".

Meridian fetches nothing. Mark the page you are on with `current`, give every link a real destination, and point `skipHref` at the page's `<main id>`.

A client-routed site (Next.js, React Router) passes its router's link as `linkComponent`, so the brand link, the navigation links and the two actions, in the bar and in the phone menu, keep client navigation: `<SiteHeader linkComponent={Link} … />` with `import Link from 'next/link'`. It receives the props of an `<a>` (`href`, `className`, `aria-current`, `aria-label`, `children`) and renders the `<a>`. Without it every link is a plain `<a>`. The skip link, the language button and GitHub are not drawn by it: the skip link is a hash jump, a language change loads the page in the other language, and GitHub is another site.

```jsx
<SiteHeader
  lang="en"
  brand={<><img src="/logo.png" alt="" width="28" height="28" />Komando</>}
  links={[{ label: 'Docs', href: '/en/docs', current: true }, { label: 'Pricing', href: '/en/pricing' }]}
  tools={{
    language: { code: 'id', href: '/id/docs' },
    github: 'https://github.com/efolusi/komando',
    primary: { label: 'Download', href: '/en/download' },
  }}
/>
```

The header renders on the server: `renderToStaticMarkup(<SiteHeader … />)` gives the whole bar and menu, so a site built to static HTML at build time needs nothing else. On a site without React, render that markup and load `browser/marketing.js` for the menu and the theme button: it does what the component does, with the same states (`aria-expanded`, the button's name, `data-open` on the panel, focus). The scrim and the scroll lock are CSS and need nothing. The X needs nothing from the page: the button holds both glyphs and CSS shows the one that matches `aria-expanded`. The close name comes from `data-label-close` on the button (`labels.close`). The page lock is CSS `html:has(...)`: a browser without `:has` (Safari before 15.4, Firefox before 121) still opens and closes the menu but does not lock the page, and on iOS before 16 `overflow:hidden` on `html` does not stop touch scroll over the scrim. See [theming § Plain HTML sites](../../guidelines/theming.md#plain-html-sites).

A long primary label wraps inside the button instead of widening the page.
