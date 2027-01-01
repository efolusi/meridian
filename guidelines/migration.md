# Migration

How Meridian retires an API, and what to change in your code before each major version.

## Policy

Meridian keeps no legacy code. A rename or removal lands in one release, with no alias and no deprecation warning, and is marked **Breaking** in [CHANGELOG.md](../CHANGELOG.md). Each one has a section below with the reason and the before and after code. The full rules are in [governance § Breaking changes](governance.md#breaking-changes).

## Finding what to change

1. Run your app in development and read the console. Every warning starts with `[meridian]`.
2. Run Guard over your source. It finds every deprecated prop on a component imported from `@efolusi/meridian`, including aliased and namespace imports:

   ```sh
   npx @efolusi/meridian-guard src
   ```

3. Where a section below says a fix is mechanical, Guard can apply it. `--fix` needs a Guard release newer than 1.22.0 (older ones stop with "unknown option --fix"). It rewrites files in place, so commit or stash first and review the diff:

   ```sh
   npx @efolusi/meridian-guard src --fix
   ```

Guard reads imports, so it does not see components used as CDN globals (`window.Drawer`) or props passed through a spread (`<Drawer {...props}>`). Search for those by hand; the development warning still catches them at runtime.

## v2.23.0

### The SiteHeader menu button has one name

The phone menu button was named "Open menu" when closed and "Close menu" when open, while `aria-expanded` changed too, so a screen reader could say the state twice. It is now named "Menu" in both languages and both states, and `aria-expanded` says open or closed. The label `labels.close` and the attribute `data-label-close` are gone; `labels.menu` still sets the name.

**Mechanical fix.** No Guard rule. Delete `close` from `labels` on `SiteHeader` and `data-label-close` from hand-written header markup, and search tests for "Open menu", "Close menu", "Buka menu" and "Tutup menu".

### A link to another site opens a new tab, decided from its address

`SiteHeader` (links, GitHub, the two actions), `SiteHeaderTools`, `FeatureCard`, `IntegrationGrid` and `Link` kept a link to another site in the tab unless told otherwise. They now open a new tab for an http or https address on another host, with `rel="noopener"` and "(opens in a new tab)" in the accessible name ("(membuka di tab baru)" in Indonesian), as `SiteFooter` did. `LegalDocument` opened a new tab without saying so; it says so now. The table of what stays is in [Link](../components/display/Link.prompt.md).

- Names changed: the GitHub button is "GitHub (opens in a new tab)", and a link with `offsite: 'GitHub'` is "Docs, on GitHub (opens in a new tab)". Search tests for the exact names "GitHub" and "Docs, on GitHub".
- A link that must stay in the tab, such as a sign-in on another host that returns, takes `external={false}` (`external: false` in the data of the header and the footer). `my.efolusi.com` stays by itself.
- `rel` is `noopener` on `SiteFooter`, `LegalDocument` and `Link external`; it was `noopener noreferrer`, and `noreferrer` on `Link`. Pass `rel` on `Link` for another value.
- In `SiteFooter`, a full address on the page's own host now stays in the tab, and a social link with a `mailto:` address no longer says it opens a new tab.
- `Link` forwards its ref, and takes `linkComponent` and `variant="plain"`, which has no look of its own.
- Remove your own words for the new tab, such as `aria-label="Docs (opens in a new tab)"` on `Link external`: the part adds them, so they would be read twice. With `aria-labelledby`, put the words in the element it names.
- `linkComponent` of `SiteHeader` draws only links inside the site. A wrapper that counted clicks on outside links there no longer sees them.
- Without `noreferrer`, the other site receives your page's origin as the referrer, as browsers do by default.
- The spoken words are hidden from sight by `tokens/base.css` of this release. With an older copy they show on the page.

**Mechanical fix.** No Guard rule. Run `scripts/check_outside_links.mjs` against the site: it lists every link that is wrong.

### The phone menu of SiteHeader shares the bar's edges, and fades in

The open menu had a side padding of 24px at every width; it now reads `--ef-site-header-gutter` and `--ef-site-header-max`, like the bar. Remove a site's own `padding-inline` on `.ef-site-header__panel`. The panel and the scrim fade in over 250 ms and the menu icon cross-fades to the X; nothing fades under `prefers-reduced-motion`. Both icons are always in the layout now, so a test that looks for the shown one reads `opacity`, not `display`. A site on its own copy of a `site-header-folds` file takes the new one.

### `--accent-word` is removed; use `--accent-text`

`--accent-word` was another name for `--accent-edge`, a colour made for shapes (3:1): 4.17:1 to 4.58:1 on the light surfaces. `--accent-text` is the token for accent-coloured words and holds 4.5:1 on every surface. Under `prefers-contrast: more` the old name followed `--accent-edge` to 9.75:1 or more in light; `--accent-text` has no stronger value there and keeps its 5.16:1 to 5.67:1.

**Before.** `color: var(--accent-word)`

**After.** `color: var(--accent-text)`

### A menu with a checked item opens on it

`DropdownMenu`, `ContextMenu` and `Menubar` put focus on the first checked item when they open, else on the first item as before. A test that presses the arrow keys from the first item presses Home first. The account menu of `SideNav` with `account.items` still opens on its first row.

### Display tracking on the brand of SiteHeader and SideNav and on PaymentCard

They read `--tracking-display` (-0.025em) instead of a literal -0.02em. A site that keeps the old spacing sets `--ef-site-header-brand-tracking: -0.02em` on `.ef-site-header`.

## v2.21.1

### The primary header action takes its icon

Not breaking; nothing changes when you pass nothing. `SiteHeaderTools` and `SiteHeader`'s `tools.primary` always drew the download icon. `primary.icon` now names it: a Meridian icon name or glyph, or `null` for no icon. The accessible name stays the label.

```jsx
<SiteHeader tools={{ primary: { label: 'Get started', href: '/start', icon: 'code' } }} />
<SiteHeader tools={{ primary: { label: 'Contact', href: '/contact', icon: null } }} />
```

## v2.21.0

### SiteHeader takes its tools as data

Every site drew its own header controls in its own order and size: a text link or a pill for the language, a bordered or bare theme button, GitHub with or without a label, 36, 40 or 44 px. `SiteHeader` now draws one set from data, `tools`, in one order (language, theme, GitHub, an account action, the primary action), boxed and 44 px. The free slots are removed: `actions`, `languageSwitch` and `themeToggle`, and the phone menu's settings group with its labels `settings`, `language` and `theme`.

**Before.**

```jsx
<SiteHeader
  brand={brand}
  links={links}
  languageSwitch={<LanguageSwitch current="en" languages={[{ code: 'id', label: 'ID', href: '/id/' }, { code: 'en', label: 'EN', href: '/en/' }]} />}
  themeToggle={<ThemeToggle />}
  actions={<Button shape="pill" size="sm" href="/download">Download</Button>}
/>
```

**After.**

```jsx
<SiteHeader
  lang="en"
  brand={brand}
  links={links}
  tools={{
    language: { code: 'id', href: '/id/' }, // the language the button switches to
    github: 'https://github.com/efolusi/<repository>', // leave out when there is none
    account: { label: 'Sign in', href: '/sign-in' }, // optional, also without github
    primary: { label: 'Download', href: '/download' },
  }}
/>
```

The theme button needs no data: it is always drawn, with the labels of `lang`. The language button shows the code it switches to, so an English page passes `id`. A sign-in link goes in `account`, a secondary button before the primary. Any other action moves into the page or the `links`. On a first visit the theme button still follows the device's setting until the visitor presses it.

The phone menu changes with it: it shows the links, then the primary action and the account action under it as full-width buttons, then the language, theme and GitHub buttons in one row. A page that styled `.ef-site-header__actions`, `.ef-site-header__panel-settings` or `.ef-site-header__setting` drops those rules. `ThemeToggle` used on its own keeps its look; its tooltip now names the action ("Switch to dark theme"), as its accessible name did.

**Mechanical fix.** No Guard rule. TypeScript flags the removed props. In plain JavaScript, search for `languageSwitch=`, `themeToggle=` and `actions=` on `SiteHeader`.

### The header standard: theme face, menu names, phone rows, fold

- `ThemeToggle` draws the icon of the theme a press switches TO (a moon on a light page, a sun on a dark one). It renders both faces, each with its icon and its name, and CSS on `<html data-theme>` (or the device theme when it is unset) shows one, so the control is right in the first frame and with script off. The button has no `aria-label` and no `title` now: its name is the shown face's text, which is also its tooltip on hover and keyboard focus. A test that read `aria-label` or `title` reads the face `[data-theme-for="light|dark"]` instead. `browser/marketing.js` no longer writes a name or title on a toggle; render the component's markup.
- The header tools' edge is `--border-control` (was `--border-strong`), and the language and GitHub buttons show their tooltip as a styled element on hover and keyboard focus instead of `title`.
- `SiteHeader`'s menu button is named "Open menu" / "Buka menu" when closed (was "Menu"). The phone menu's nav keeps the name "Menu", now from `labels.panel`.
- Phone menu rows are plain rows at least 52px high with a divider under each; the current page is semibold with no ground.
- The brand is 22px, weight 600, line height 1, letter spacing -0.02em, 10px from its mark (was 16px bold, 8px), the look of the live product headers. A site with another look sets `--ef-site-header-brand-size`, `--ef-site-header-brand-weight`, `--ef-site-header-brand-tracking` and `--ef-site-header-brand-gap` on `.ef-site-header`.
- The bar has the live headers' container and edge: content at most 1200px with a 16px gutter (was `--container-max` with a 24px gutter), 64px high below the fold (was 60px), and a 1px bottom edge always shown (it was drawn only after the page scrolled; `data-scrolled` is gone). A site with another container sets `--ef-site-header-max` and `--ef-site-header-gutter` on `.ef-site-header`.
- New: `fold`, the live switch width of your site: 859 by default (Cops, Zoyya, Serv; the default was 860), or 868 Toolips, 872 Cuwan, 899 Komando, 911 Kongkow, 1080 Trady with `site-header-folds/<N>.css` linked beside your styles. A link's new `offsite` adds the place to its name ("Docs, on GitHub").
- The menu and close icons draw a stroke of 2 (was 1.5); set `--ef-site-header-menu-stroke` on `.ef-site-header` for another (Toolips: 1.5).

**Mechanical fix.** No Guard rule. Search tests and page scripts for `aria-label` or `title` read from a `[data-slot="theme-toggle"]`, and for the name "Menu" on the menu button.

## v2.20.0

### An IntegrationGrid glyph mark is drawn plain

A glyph mark sat on the copper accent square in the accent ink. It now sits on the neutral square in the ink of the text, so a brand glyph such as `x-brand` is the plain mark. An image mark is drawn as it is, as before. Nothing to change in code.

## v2.18.0

### An icon name draws only under IconNames (npm package)

Every component carried the whole icon map, so a page with three icons shipped all 125. Components now pass their own glyphs, and the npm `Icon` draws a name only under `IconNames`. There is no fallback to the map: a name with no `IconNames` above it throws while rendering on the server and in development, with the glyph to import in the message, and a production browser draws nothing. The CDN bundle and the copy-in registry keep drawing names.

**Before.** `<Icon name="check" />`, `<Button iconLeft="refresh-cw">`, a list of names (`const ICONS: string[] = ['laptop', 'server']`), or markup read from `@efolusi/meridian/icons/_svg.js`.

**After.** Either keep the names and add `IconNames` once in each root that renders a document (the root layout, `global-error`, `global-not-found`), which brings every glyph:

```tsx
// before
<body>{children}</body>
// after
import { IconNames } from '@efolusi/meridian/icons/IconNames.js';
<body><IconNames>{children}</IconNames></body>
```

Or import each icon as a glyph, which brings only those:

```tsx
// before
import { Icon, Button } from '@efolusi/meridian';
const ICONS: string[] = ['laptop', 'server'];
<Icon name="check" size={16} />
<Button iconLeft="refresh-cw">Retry</Button>
// after
import { Icon } from '@efolusi/meridian/icons/Icon.js';
import type { IconGlyph } from '@efolusi/meridian/icons/Icon.js';
import { Button } from '@efolusi/meridian/forms/Button.js';
import { checkGlyph } from '@efolusi/meridian/icons/check.js';
import { refreshCwGlyph } from '@efolusi/meridian/icons/refresh-cw.js';
import { laptopGlyph } from '@efolusi/meridian/icons/laptop.js';
import { serverGlyph } from '@efolusi/meridian/icons/server.js';
const ICONS: IconGlyph[] = [laptopGlyph, serverGlyph];
<Icon name={checkGlyph} size={16} />
<Button iconLeft={refreshCwGlyph}>Retry</Button>
```

The export is the name in camel case with `Glyph` after it (`trash-2` is `trash2Glyph`). Markup read from `_svg.js` is the glyph's `svg` (`checkGlyph.svg`). A name typed `string` no longer type-checks where an icon goes: type it `IconName`, or pass glyphs.

**Mechanical fix.** No Guard rule. Run `next build` (or `next dev`): every page that still passes a name without `IconNames` fails its prerender with the import to add.

### Badge variant="sample" is removed

**Before.** `<Badge variant="sample" size="page">Sample output</Badge>`.

**After.** No sample mark. Remove the badge; a page that keeps `variant="sample"` gets the default badge.

### A page can take base.css and the stylesheet of each component (not breaking)

`styles.css` is unchanged. A page that wants only its own CSS imports `@efolusi/meridian/base.css` and `@efolusi/meridian/<group>/<Name>.css` beside each component, in any order: [frameworks.md](frameworks.md#ship-only-what-a-page-uses).

## v2.5.0

### The ember ramp is gone and the accent is copper

design-tokens v0.8.0 (vendored in v2.5.0) makes the interface accent the owl's copper, `#CD8F69`, in both themes, and removes the `ember` ramp. There is no alias. Six names stop existing: `--ember-50`, `--ember-100`, `--ember-150`, `--ember-300`, `--ember-600` and `--ember-700` (in `tokens.json`: `ember.50` and so on). A `var()` that points at a missing property is silently invalid, so the colour falls back to the inherited one: search your own CSS for `ember`.

**Before.** `var(--ember-600)` for a brand colour, `var(--accent)` as a border, icon, line or thin fill on a light surface.

**After.** A brand colour is `--accent` (fill), `--text-link` (text) or `--copper-300` to `--copper-600` (the new ramp). A shape drawn with the accent on a light surface is `--accent-edge`: copper is 2.47 to 2.72:1 on the surfaces, under the 3:1 a shape needs (WCAG 1.4.11). The label on an accent fill is ink (`--accent-contrast`) in both themes, no longer white in light.

```css
/* before */
.badge-dot { background: var(--ember-600); }
.my-switch[aria-checked="true"] { background: var(--accent); }
/* after */
.badge-dot { background: var(--copper-500); }
.my-switch[aria-checked="true"] { background: var(--accent); box-shadow: inset 0 0 0 1px var(--accent-edge); }
```

Also check, in light, primary buttons, checked states, tabs and charts: they change colour. Links in running text carry an underline now (`Link`, and classless anchors inside `p`, `dd`, `blockquote` and `figcaption`; from 2.5.1 also `li`, `td`, `caption`, `label` and the Alert description, but never inside `nav`, `[role=navigation]`, `[role=menu]`, `[role=menubar]`, `[role=tablist]` or `[role=toolbar]`). A disabled primary `Button` or solid `IconButton` is flat neutral, no longer faded copper. `CardTitle` is an `h2` (pass `as` for another level) and `Alert` draws a default icon per variant (`icon={false}` for none).

## v2.0.0

### FeatureCard tone="cocoa" is tone="band"

design-tokens v0.7.0 renamed `tone.cocoa` to `tone.band`: its fill is the warm band (`--surface-brand`) and its text `--text-on-brand`. Cocoa stays only in the marks and the wordmark. There is no alias.

**Before.** `tone="cocoa"`, a dark cocoa card with light text; CSS `--tone-cocoa-fill`, `--tone-cocoa-on-fill`.

**After.** `tone="band"`, the warm band with dark ink; CSS `--tone-band-fill`, `--tone-band-on-fill`.

```jsx
// before
<FeatureCard tone="cocoa" title="Token" />
// after
<FeatureCard tone="band" title="Token" />
```

### TopNav is chrome glass; floating and sticky are opt-in

`TopNav` keeps its layout: static and full width, now on chrome glass instead of the 85% page colour with a blur. Two props are new and off by default: `floating` (a pill inset from the edges) and `sticky` (stays at the top and blurs what scrolls under it; the page then keeps `--ef-topnav-space` free at the top). The recommended look is both.

```jsx
// before
<TopNav title="Docs" />            // sticky, blurred 85% page colour
// after: the recommended look
<TopNav title="Docs" floating sticky />
```

### --text-on-brand is dark ink on the warm band

`--surface-brand` is the warm band now, and `--text-on-brand` is dark ink on it (light in dark). Code that put `--text-on-brand` on a fixed dark fill gets dark text on a dark fill.

**Before.** `--text-on-brand` was white, used on cocoa fills.

**After.** On the band, keep `--text-on-brand`. On a fixed dark fill (a file-type colour, a photo) use `--text-on-media`. Meridian's brand `Button` is the band (`--surface-brand`, hover `--surface-brand-hover`); `Questionnaire`'s primary button is the accent.

```css
/* before */ .my-chip { background: var(--brand-700); color: var(--text-on-brand); }
/* after  */ .my-chip { background: var(--brand-700); color: var(--text-on-media); }
```

## v1.31.0

### ThemeToggle offers light and dark only

The theme switch has two choices, `light` and `dark`, in every product (rule of 2026-11-22). The `system` choice, its icon and its label are gone. A first visit starts in the device's theme and stores nothing; the choice is kept once the person switches.

**Before.** The button cycled Light, Dark, System. `readThemePreference()` returned `'system'` with no choice. `ThemePreference` included `'system'`. `refreshSystemCookie()` existed. `labels` took a `system` key. The button carried `data-preference`.

**After.** The button flips between Light and Dark and shows the theme in use. `readThemePreference()` returns `null` with no choice. `ThemePreference` is `'light' | 'dark'`. `refreshSystemCookie()` is removed. `labels` takes `light`, `dark` and `next`. The button carries `data-theme-shown`, and its `aria-label` names the action ("Switch to dark theme", "Ganti ke tema gelap"). `resolveTheme(null)` and `applyTheme(null)` give the device's theme. `writeThemePreference()` refuses anything but `light` or `dark` and returns `null`.

```jsx
// before
const pref = readThemePreference();          // 'light' | 'dark' | 'system'
<ThemeToggle labels={{ system: 'Auto' }} />
// after
const pref = readThemePreference();          // 'light' | 'dark' | null
<ThemeToggle labels={{ next: 'Switch to' }} />
```

A `system` value stored in a visitor's browser by an earlier release is read as no choice and removed once by the reader and by `themeInitScript()`. That is visitor data, not an alias. `themeInitScript()` no longer writes the cookie, so a site that hard-codes its hash needs the new hash from `browser/hashes.json`.

**Mechanical fix.** No Guard rule. Remove `system` from your `labels`, any `ThemePreference` switch and any `data-preference` selector; the CSS for the markup in `marketing.js` drops the `system` icon.

### Logo path

The Meridian mark is the logo-system file at `assets/meridian.svg` (rule: one logo per product). The old path (named in the CHANGELOG entry) is gone, and the mark is now square (viewBox 64 by 64) where it was wide.

**Before.** The image at the old path with `width="30" height="16"`, and the matching old class in `site/site.css`.
**After.** `<img src="assets/meridian.svg" width="32" height="32">`, `.meridian-logo`. The minimum size is 32px square.

**Mechanical fix.** No Guard rule. Replace the path in your copies and give the image a square box; copy the new file from the release, not from the old one.

## v1.25.0

### Drawer `modal`

Removed in 1.25.0. It had been ignored since 1.22.0.

**Why.** A Drawer is always modal: it draws a scrim, traps focus and locks page scroll. The `modal` prop was accepted but never read, so `modal={false}` looked like a non-modal drawer and behaved like a modal one. Removing the prop makes the type say what the component does.

**Before**

```jsx
<Drawer modal={false} direction="right">
  <DrawerTrigger asChild><Button>Filters</Button></DrawerTrigger>
  <DrawerContent>…</DrawerContent>
</Drawer>
```

**After**

```jsx
<Drawer direction="right">
  <DrawerTrigger asChild><Button>Filters</Button></DrawerTrigger>
  <DrawerContent>…</DrawerContent>
</Drawer>
```

**Mechanical fix.** Yes. The prop never changed behaviour, so deleting it, whatever its value, leaves the rendered page identical. `meridian-guard --fix` removes `modal`, `modal={false}`, `modal={true}` and `modal={expression}` from every `Drawer` it can see. If the removed expression was the only use of a variable, your linter will then report the variable as unused.

**If you wanted a non-modal panel.** Meridian has never shipped one, and the Drawer did not provide it either. For content that sits beside the page and stays interactive, make it part of the page layout (a column in your grid, for example) rather than an overlay.

### Status and variant names

**Why.** One status meant several names (`ok` and `success`, `err`, `error` and `danger`). Every status-bearing component now uses `success`, `warning`, `danger`, `info`, `neutral` and `busy`.

| Component | Prop | Old | New |
|---|---|---|---|
| StatusDot | `status` | `ok`, `warn`, `err`, `off` | `success`, `warning`, `danger`, `neutral` |
| Terminal | line `type` | `ok`, `err` | `success`, `danger` |
| Console, WebPreview | log `level` | `warn`, `error` | `warning`, `danger` |
| ToolCall, Sandbox | `status` | `running`, `error` | `busy`, `danger` |
| GeneratedImage | `status` | `generating`, `error` | `busy`, `danger` |
| Button, Alert, Badge, Bubble, DropdownMenuItem, ContextMenuItem, InputGroupButton | `variant` | `destructive` | `danger` |
| Button, InputGroupButton | `variant` | `outline` (the same look as `secondary`) | `secondary` |

**Before**

```jsx
<StatusDot status="ok" label="API" />
<Button variant="destructive">Delete</Button>
```

**After**

```jsx
<StatusDot status="success" label="API" />
<Button variant="danger">Delete</Button>
```

**Mechanical fix.** No Guard rule. Search for the old values and replace them; an old value now falls back to the component's default look.

### Toast `type`

**Why.** The toast manager took `type: 'error'` and drew it as `danger`. It now takes `danger`, like every other component. `toast.promise` marks a rejected promise `danger`. The `error` key of `toast.promise` options stays: it names the rejection callback, not a type.

**Before**

```js
toast.add({ title: 'Deploy failed', type: 'error' });
```

**After**

```js
toast.add({ title: 'Deploy failed', type: 'danger' });
```

**Mechanical fix.** No Guard rule. Replace `type: 'error'` in `toast.add` calls. A toast with `type: 'error'` now shows as `info`.

## Earlier breaking changes

1.21.0 and 1.21.2 removed shorthand renderers and the first wave of prop aliases in minor releases. Those entries in [CHANGELOG.md](../CHANGELOG.md) list each removal and its replacement; there is no deprecation warning or Guard rule for them.

## Breaking something (contributors)

Follow [governance.md, Breaking changes](governance.md#breaking-changes). The section for the release goes here: a `### Component \`prop\`` heading under the release, with the reason and the before and after code, and whether `meridian-guard --fix` can apply it.
