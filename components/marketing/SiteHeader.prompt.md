# SiteHeader

The header of every Efolusi product page. It brings the skip link, the brand, the primary links, the `languageSwitch`, `themeToggle` and `actions` slots, and a phone menu below 860px.

On a phone the bar holds the brand and the menu button. The open menu lies over the page under the bar and moves nothing: a scrim (`--overlay-scrim`) dims the page below it, the page behind it does not scroll and keeps its scroll position, and a tap on the scrim, Escape, the close button (the menu button turns into an X and is named "Close menu") or choosing a link or an action closes it. Focus goes into the menu when it opens and back to the menu button when it closes. The menu is a navigation named "Menu" (`labels.menu`), not a dialog: Tab can leave it, and tabbing into the page closes it.

The menu has three parts, top to bottom: the `links` as 44px rows; the `actions` as full-width large buttons, the one that comes last in `actions` (the primary) on top, as in the footer of a Dialog on a phone; and a group named "Settings" with a labelled row for the `languageSwitch` ("Language") and one for the `themeToggle` ("Theme"), each row 56px high. A switch in that group, such as the theme button, keeps the menu open. Set `lang="id"` for the Indonesian labels; `labels` overrides `menu`, `close`, `skip`, `nav`, `settings`, `language` and `theme`.

Meridian fetches nothing: the account entry and the main call to action go in `actions`, the `ThemeToggle` in `themeToggle` and a `LanguageSwitch` in `languageSwitch` (the same component the `SiteFooter` takes). Each slot renders twice, once in the bar and once in the menu (only one shows at a time), so put no `id` inside them and keep any state they need outside. A `ThemeToggle` or a `LanguageSwitch` you still pass in `actions` is found and drawn in the settings group as its own slot would be (the slot wins when both are given); an element of your own that is not one of them stays among the buttons, and one marked `data-slot="theme-toggle"` keeps the menu open when used. Mark the page you are on with `current`, give every link a real destination, and point `skipHref` at the page's `<main id>`.

A client-routed site (Next.js, React Router) passes its router's link as `linkComponent`, so the brand link and the navigation links, in the bar and in the phone menu, keep client navigation: `<SiteHeader linkComponent={Link} … />` with `import Link from 'next/link'`. It receives the props of an `<a>` (`href`, `className`, `aria-current`, `aria-label`, `children`) and renders the `<a>`. Without it every link is a plain `<a>`, as before. The skip link, the `languageSwitch` and the `actions` are not drawn by it: the skip link is a hash jump, a language change loads the page in the other language, and the `actions` are yours. Choosing a link made by the component closes the phone menu like any link.

```jsx
<SiteHeader
  brand={<><img src="/logo.png" alt="" width="28" height="28" />Komando</>}
  links={[{ label: 'Docs', href: '/en/docs', current: true }, { label: 'Pricing', href: '/en/pricing' }]}
  languageSwitch={<LanguageSwitch current="en" languages={[{ code: 'id', label: 'ID', href: '/id/docs', name: 'Bahasa Indonesia' }, { code: 'en', label: 'EN', href: '/en/docs', name: 'English' }]} />}
  themeToggle={<ThemeToggle />}
  actions={<Button shape="pill" size="sm">Get in touch</Button>}
/>
```

On a site without React, render the same markup (the React component's server output, `renderToStaticMarkup(<SiteHeader … />)`, is exactly it) and load `browser/marketing.js` for the menu: it does what the component does, with the same states (`aria-expanded`, the button's name, `data-open` on the panel, focus). The scrim and the scroll lock are CSS and need nothing. The X needs nothing from the page: the button holds both glyphs and CSS shows the one that matches `aria-expanded`; a page that swaps the icon itself drops that swap. The close name comes from `data-label-close` on the button (`labels.close`). The page lock is CSS `html:has(...)`: a browser without `:has` (Safari before 15.4, Firefox before 121) still opens and closes the menu but does not lock the page, and on iOS before 16 `overflow:hidden` on `html` does not stop touch scroll over the scrim. See [theming § Plain HTML sites](../../guidelines/theming.md#plain-html-sites).

The Buttons in `actions`, in the bar and in the menu, wrap a long label inside the button instead of widening the page.
