# SiteHeader

The header of every Efolusi product page. It is 76px high above the fold and 64px below it, its 1px bottom edge included. It brings the skip link (shown on focus below the bar, so it covers nothing of it), the brand, the primary links, the header tools (`tools`) and a phone menu at the fold (859px by default) and below.

`tools` is data, not markup, so every site draws the same controls in the same order at the same size: a boxed language button (a globe and the code of the language it switches to, ID or EN; the language's full name is its tooltip and, with the code after it, its accessible name), a boxed theme button (its icon is the theme a press switches to, a moon on a light page and a sun on a dark one, and its name and tooltip say that action, such as "Switch to dark theme"; both faces are in the markup and CSS on `<html data-theme>` shows the right one, so it is right in the first painted frame and with script off), GitHub as an icon-only boxed button (name and tooltip "GitHub"), an optional account action such as Sign in (a secondary button), then the site's one primary action. Each control is 44px high with a 1px `--border-control` edge; the language, theme and GitHub tooltips show on hover and on keyboard focus. The theme button is always there; leave out `language` on a site in one language, `github` on a site without a repository and `account` on a site without accounts; `account` does not need `github`. On a first visit the theme button follows the device's setting (`prefers-color-scheme`) until the visitor presses it. The bar is 76px high above the fold (the 44px tools with 16px above and below) and 64px below it, with a 1px bottom edge always shown (77px and 65px in all, as the live product headers measure). Its content is as wide as the live headers' container: at most 1200px, centred, with a 16px gutter on each side; a site sets its own with `--ef-site-header-max` and `--ef-site-header-gutter` on `.ef-site-header`. The wordmark stands 32px clear of the links beside it. The brand keeps one look at every width, by default 22px, weight 600, line height 1, letter spacing `--tracking-display` (-0.025em), 10px between the mark and the word. A site with another look sets it on `.ef-site-header` in its own stylesheet, so a strict `style-src` holds: `--ef-site-header-brand-size`, `--ef-site-header-brand-weight`, `--ef-site-header-brand-tracking` and `--ef-site-header-brand-gap` (Cops: `23px`, `650`, `-0.03em`, `10px`).

Below the fold (859px and below by default, the switch width of the live Cops, Zoyya and Serv headers; a site with another live switch width passes `fold={868}` Toolips, `{872}` Cuwan, `{899}` Komando, `{911}` Kongkow or `{1080}` Trady and links `site-header-folds/<N>.css` beside its styles: each fold is a static file only that site loads, so a strict `style-src` holds and no site ships another's rules; another value falls back to 859 with a warning) the bar holds the brand and the menu button. The open menu lies over the page under the bar and moves nothing: a scrim (`--overlay-scrim`) dims the page below it, the page behind it does not scroll and keeps its scroll position, and a tap on the scrim, Escape, the menu button (its icon turns into an X; its name stays "Menu" and `aria-expanded` says open or closed, so a screen reader says the state once) or choosing a link closes it. Focus goes into the menu when it opens, on the first link, and back to the menu button when it closes; the first link shows its ring only after a keyboard open (Enter or Space), not after a tap or a click. The menu rows are plain text with a divider under each, with no ground and no corner at rest; a focused row's ring takes the `--radius-md` corner (16px) and sits inside the panel's padding. The menu and close icons draw a stroke of 2, as the live headers do; a site sets its own with `--ef-site-header-menu-stroke` (Toolips: `1.5`). The desktop links, and the current link's sunken ground, take the header standard's corner, `--radius-md` (16px); a site sets its own with `--ef-site-header-link-radius` on `.ef-site-header`. The menu is a navigation named "Menu" (`labels.panel`), not a dialog: Tab can leave it, and tabbing into the page closes it.

The menu shows, top to bottom: the `links` as plain rows at least 52px high, 17px text, a divider under each, the current page in semibold (`aria-current`) with no bar or ground; the primary action as a full-width large button, and the account action under it, also full width; then the language, theme and GitHub buttons in one row, the same boxed buttons as in the bar, their tooltips opening from the start edge so they stay on screen. The two actions are stacked, not side by side: at 320px two labels such as "Hubungi kami" and "Masuk" do not share a row at the 44px minimum without wrapping, and the primary comes first in reading order, as it is the main action. The theme button keeps the menu open; the language button, GitHub and the two actions close it. Set `lang="id"` for the Indonesian labels; `labels` overrides `menu`, `skip`, `nav`, `panel` and `on`. A link that leaves the site passes `offsite: 'GitHub'`: its text stays and its name becomes "Docs, on GitHub".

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

The header renders on the server: `renderToStaticMarkup(<SiteHeader … />)` gives the whole bar and menu, so a site built to static HTML at build time needs nothing else. On a site without React, render that markup and load `browser/marketing.js` for the menu and the theme button: it does what the component does, with the same states (`aria-expanded`, `data-open` on the panel, focus). The scrim and the scroll lock are CSS and need nothing. The X needs nothing from the page: the button holds both glyphs and CSS shows the one that matches `aria-expanded`. The page lock is CSS `html:has(...)`: a browser without `:has` (Safari before 15.4, Firefox before 121) still opens and closes the menu but does not lock the page, and on iOS before 16 `overflow:hidden` on `html` does not stop touch scroll over the scrim. See [theming § Plain HTML sites](../../guidelines/theming.md#plain-html-sites).

A long primary label wraps inside the button instead of widening the page.

## Keep the phone menu to the header standard

Line 45 of the header standard: the open phone menu shows the links as rows, then the primary (and Sign in) full width, then language, theme and GitHub in one row of boxed tools. SiteHeader builds that order from `tools`, so use the props for it:

- Give the language as `tools.language`, never as a link in `links`. A link with `hreflang`, a link to a language root (`/id`, `/en-US`) or a link named as a language in itself (`Bahasa Indonesia`, `English`) warns in the console, because it would be a full-width row.
- SiteHeader draws no `children`. Children are dropped with a warning; put links in `links` and tools in `tools`.
- With `fold={N}` other than 859, link `site-header-folds/<N>.css`. Without it SiteHeader warns once the page has loaded.
- A site stylesheet cannot stretch or stack the boxed tools through `display`, `flex`, `flex-direction`, `width`, `min-width` or `height`. Those are `!important` inside Meridian's layer, the only way a layered rule outranks a later unlayered one (for example `header a{display:block;width:100%}`). Everything else, such as `margin`, `padding` or `max-width`, a site rule can still change, so check the menu (below).

### Check a site's phone menu

`scripts/check_phone_menu.mjs` checks any site's open phone menu against line 45, whatever draws the header. Run it in the site's own CI, against the site's own page, with a copy pinned to a Meridian tag:

```sh
git clone --depth 1 --branch v<tag> https://github.com/efolusi/meridian && cp meridian/scripts/check_phone_menu.mjs meridian/scripts/chrome_launch.mjs .
node check_phone_menu.mjs https://site.example/en --github required
```

It needs `playwright` with Chromium installed. At 320 and 390px (`--widths` changes this), light and dark, it opens the menu and fails when a `hreflang` link is a full-width row, when a theme control is a full-width row, or when the panel does not end in one row of boxed tools at least 44px high. Pass `--github required` on a site whose repository is public: the row must then hold a link to github.com. The exit code is 0 on a pass, 1 on a failure and 2 on a usage error.
