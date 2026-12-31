# Meridian

**A general-purpose open-source design system by [Efolusi](https://efolusi.com).** 144 accessible React components, 417 design tokens in light, dark and compact, 12 blocks, and 8 full example apps, served browser-native with **no build step**. The counts on this page are of `main`, which can hold work not yet released; the [npm page](https://www.npmjs.com/package/@efolusi/meridian) gives the count of the version it installs.

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-7A4E2B.svg)](LICENSE)
[![Components](https://img.shields.io/badge/components-144-A0693C.svg)](https://meridian.efolusi.com/site/Components.dc.html)
[![npm](https://img.shields.io/npm/v/@efolusi/meridian?color=A0693C&label=npm)](https://www.npmjs.com/package/@efolusi/meridian)

**[Live docs](https://meridian.efolusi.com)** · [Components](https://meridian.efolusi.com/site/Components.dc.html) · [Blocks](https://meridian.efolusi.com/site/Blocks.dc.html) · [Example apps](https://meridian.efolusi.com/site/Examples.dc.html) · [Themes](https://meridian.efolusi.com/site/Themes.dc.html)

Warm paper, espresso ink and hairline structure, in a light and a dark theme. It runs with React 18 or 19 and a bundler; the four-tag CDN page uses React 18.

## Ecosystem

Shared tokens: [Design Tokens](https://github.com/efolusi/design-tokens). The SwiftUI design system for Mac, iPhone and iPad: [Glamor](https://github.com/efolusi/glamor). Short map: [guidelines/ecosystem.md](guidelines/ecosystem.md).

## Principles

- **The zero-build path comes first.** The four-tag CDN page never regresses for the sake of the npm build; where the two differ, the difference is deliberate and documented.
- **Accessible by default.** WCAG 2.2 AA is the target: visible focus, full keyboard paths, contrast in both themes, reduced motion respected. A component that takes an ARIA role implements that role's whole keyboard contract.
- **Every claim is a check.** "Accessible", "reproducible" and "the types compile" are gates in `npm run check`, not adjectives. For "accessible" those are the WCAG AA contrast gate (`scripts/check_contrast.py`), the keyboard, focus-ring and tap-target tests (`tests/keyboard*.test.jsx`, `tests/menu-focus-ring.test.jsx`, `tests/tap-targets-display.test.mjs`) and the headless smoke run in CI.
- **No legacy code.** A rename lands in one release with no alias or warning, and every caller, product apps included, changes with it ([governance](guidelines/governance.md#breaking-changes)). The [migration guide](guidelines/migration.md) lists every breaking change with before and after code.
- **What an upgrade can break.** While Meridian is used only inside Efolusi, a minor version can rename or remove a prop, token or file; a patch never does. Each such change is marked **Breaking** in [CHANGELOG.md](CHANGELOG.md), with before and after code in the [migration guide](guidelines/migration.md). Pin an exact version and read both before you move up. Five packages always ship together under one version number: `@efolusi/meridian`, `@efolusi/meridian-tokens`, `@efolusi/meridian-icons`, `@efolusi/meridian-guard` and `@efolusi/meridian-cli`.

## Quickstart

Four tags. No install, no bundler, no config: every component lands on one global.

```html
<link rel="stylesheet" href="https://meridian.efolusi.com/styles.css">
<script src="https://unpkg.com/react@18.3.1/umd/react.production.min.js" integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z" crossorigin="anonymous"></script>
<script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js" integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1" crossorigin="anonymous"></script>
<script src="https://meridian.efolusi.com/_ds_bundle.js"></script>
```

```jsx
const { Button, Card, CardContent, CardHeader, CardTitle, Stat } = window.EfolusiDesignSystem_4ffc3d;

<Card style={{ '--card-spacing': '20px' }}>
  <CardHeader><CardTitle>Revenue</CardTitle></CardHeader>
  <CardContent><Stat label="MRR" value="$48.2k" delta="12.4%" direction="up" /></CardContent>
  <CardContent><Button onClick={save}>Save changes</Button></CardContent>
</Card>
```

The React tags carry Subresource Integrity hashes, so the browser refuses a file that changed on the CDN. The two `meridian.efolusi.com` tags have none: those URLs always serve the newest release, so a fixed hash would break on the next deploy. To pin every file, self-host `styles.css` and `_ds_bundle.js` from a release and add your own hashes.

A complete runnable page is in [`hello.html`](hello.html). Open it in a browser; nothing else is required.

Dark mode and compact density are attribute scopes, not rebuilds:

```html
<html data-theme="dark" data-density="compact">
```

### Other ways to install

| Path | When to use it | How |
|---|---|---|
| **npm** | you have a bundler (Vite, Next, Remix) | `npm install @efolusi/meridian` |
| **CDN** (above) | prototypes, demos, a single-file artifact | the four tags above |
| **Vendor the folder** | you want to own and edit the source | copy the repo; link `styles.css` and `_ds_bundle.js` |
| **Vendor one component** | you need Button, not all 144 | `npx @efolusi/meridian-cli add button`, or copy `components/<group>/<Name>.jsx` + `.d.ts` by hand (Apache-2.0: keep the license notice) |

**From the registry.** The registry client is the [Meridian CLI](#meridian-cli): `npx @efolusi/meridian-cli add button` installs an item's editable source, types, usage guidance, and the Meridian items it needs. Another client that reads the same item files (`registry.json` and its `$schema`) installs from an item's address, such as `https://meridian.efolusi.com/site/registry/button.json`, or from the short address `efolusi/meridian/<item>`. The same catalog is served at `https://meridian.efolusi.com/site/registry.json`, with items under `https://meridian.efolusi.com/site/registry/<item>.json`.

### Meridian CLI

The CLI copies a component's source, types and usage notes into your project,
along with the Meridian items it imports, from the hosted registry:

```bash
npx @efolusi/meridian-cli add button
npx @efolusi/meridian-cli add dialog tabs --dir src/ui --dry-run
npx @efolusi/meridian-cli list
```

It refuses to overwrite files you changed unless you pass `--overwrite`, and it
prints the npm packages to install instead of running npm. See the
[CLI guide](packages/cli/README.md) for every option, exit code, and what it
refuses to write.

### Meridian Guard

Guard checks authored React code against Meridian's generated component, icon,
token, deprecation, and accessibility contracts:

```bash
npm install --save-dev @efolusi/meridian-guard
npx meridian-guard src
```

See the [Guard guide](packages/guard/README.md) for CI, JSON output, exit codes,
the programmatic API, and current static-analysis boundaries.

### npm

```bash
npm install @efolusi/meridian
```

```js
import '@efolusi/meridian/styles.css';        // once, at the app root
import { Button, Field, FieldLabel } from '@efolusi/meridian';

// or per component, for the smallest graph, with or without the extension:
import { Button } from '@efolusi/meridian/forms/Button.js';
```

A page that ships only the CSS and icons it uses imports `base.css` once instead of `styles.css`, then the CSS file beside each component it uses and each icon as a glyph:

```js
import '@efolusi/meridian/base.css';           // once: tokens, fonts, the base layer
import '@efolusi/meridian/forms/Button.css';   // beside forms/Button.js
import { Button } from '@efolusi/meridian/forms/Button.js';
import { checkGlyph } from '@efolusi/meridian/icons/check.js';

<Button iconLeft={checkGlyph}>Save</Button>
```

To pass icon names (`iconLeft="check"`), put `<IconNames>` from `@efolusi/meridian/icons/IconNames.js` around the app once. A site with its own base that uses no component imports `@efolusi/meridian/tokens.css`. The details and the measured sizes are in [frameworks.md](guidelines/frameworks.md#ship-only-what-a-page-uses).

`react` and `react-dom` are peer dependencies (>=18). The package depends on `recharts`, and on `es-toolkit` 1.53.1 or later (raised for a published advisory, GHSA-mc5p-3gj7-h877), which `recharts` uses. The package is the same source as the CDN bundle, compiled to ES modules, and it carries its own fonts, so the stylesheet works with no extra asset setup. Types are included and compile against `@types/react` 18 and 19.

## Design language

The decisions in one page, in the order of the design-references checklist, are in **[DESIGN.md](DESIGN.md)**: colours with the surface ladder, type, layout, elevation, shapes, component states, do and don't, breakpoints, and the known gaps. Palette, type, spacing, motion, and the voice rules live in **[guidelines/brand.md](guidelines/brand.md)**. Accessibility, forms, and governance are in [`guidelines/`](guidelines/).

## What it covers

Meridian is general-purpose: the primitives and the patterns for an entire product surface, not just a component grab-bag. The example apps in `showcases/` put them to work across the archetypes most teams reach for:

- **AI workspace**: chat threads, tool calls, run steps, an inline terminal → ChatMessage, PromptComposer, AgentRun, Terminal.
- **Infrastructure console**: clouds, databases, SSL, DNS, health at a glance → StatusDot, KeyValueList, CopyField, Table, Terminal.
- **File tools**: upload, convert, encode/decode, scan → FileDrop, FileTile, Progress.
- **Trading & finance**: portfolios, positions, P&L, live signals → Sparkline, Stat, Table, PaymentCard.
- **Admin & marketing**: dashboards, settings, pricing, docs → the full display, navigation, and data tiers.

Meridian has its own three-stroke mark (`assets/meridian.svg`): a minimal `///` symbol and forward path rendered in espresso, paired with warm sand neutrals, humanist sans type, a 4px-to-28px radius scale, comfortable density, light and dark themes, Lucide icons, and short motion without a bounce.

## Blocks

Pre-composed sections in `blocks/` ([preview them](https://meridian.efolusi.com/site/Blocks.dc.html)): App shell, Login, Stats dashboard, Settings, Hero, Pricing, FAQ, 404 page, 500 page, Offline state, Empty state, Activity feed. Copy a block's markup as the starting point for a page. They compose the primitives, so they inherit theme + density automatically.

## Landing rhythm (opt-in)

`landing.css` is a separate, opt-in layer for marketing pages: `--section-y`, `--hero-top`, `--hero-bottom`, `--page-hero-top`, `--page-hero-bottom` (64/80/96px section rhythm across phone, tablet, desktop) plus thin `.mrd-section`, `.mrd-hero`, `.mrd-page-hero` and `.mrd-container` classes.

It is deliberately **not** part of the token contract: how much air sits between marketing sections belongs to the page, not to a component. Import it only where you want that rhythm.

```html
<link rel="stylesheet" href="https://meridian.efolusi.com/landing.css">
```
```js
import '@efolusi/meridian/landing.css'
```

## Not-found page (opt-in)

`not-found.css` holds the rules of the shared 404 page (`404.html`, the `.ef-notfound` classes). Only that page loads it, after `styles.css`. Apps that inline `tokens/base.css` as critical CSS do not carry them. See [frameworks.md](guidelines/frameworks.md#a-404-page-on-a-static-site).

```html
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/not-found.css">
```
```js
import '@efolusi/meridian/not-found.css'
```

## Theming & density

- **Dark theme:** set `data-theme="dark"` on `<html>` or any subtree. Only semantic aliases remap (espresso surfaces, cream text, caramel links, retuned status tints); ramps stay fixed. Components are theme-safe because they style against semantic tokens only.
- **Compact density:** set `data-density="compact"` for data-heavy ops views: control heights drop to 24/30/38px and table rows tighten via `--table-pad-y/x`.
- Both are attribute scopes, so a dark page can host a light card and vice versa. See the [Themes page](https://meridian.efolusi.com/site/Themes.dc.html).
- **Fonts:** Bricolage Grotesque, Figtree and JetBrains Mono (all OFL) ship as variable WOFF2 in `assets/fonts/`. Replace the files to swap faces; `guidelines/theming.md` covers the rest.

## Guidelines

- `guidelines/brand.md`: palette derivation, type and spacing scales, motion, iconography, voice and copy rules
- `guidelines/motion.md`: the one page of the motion rule: when to animate, durations, easing, enter scale, exits, press 0.98, reduced motion, the theme swap
- `guidelines/breakpoints.md`: the four viewport widths (xs 480, sm 640, md 768, lg 1024), what collapses at each, and the test that fails any other width
- `guidelines/theming.md`: bring your own brand: token layers, the semantic override set, dark-mode invariants, font swaps, contrast duties
- `guidelines/forms.md`: validation timing (blur → change → submit), error copy, submit states, async checks
- `guidelines/patterns.md`: the product-state playbook: loading, empty, error, destructive flows, and agent surfaces
- `guidelines/language.md`: one language choice for every site (`@efolusi/meridian/lang`): cookie, browser, country, fallback, the addresses (`/en/*` and `/id/*`, the root a `307` picker, old unprefixed addresses `308` to `/en/*`) with Next.js middleware, and the canonical and hreflang lines
- `guidelines/agent-readiness.md`: what every site serves to AI agents (`@efolusi/meridian/agent`): robots.txt with Content-Signal, the Link header, Markdown by `Accept`, llms.txt and llms-full.txt, SoftwareApplication JSON-LD, the Agent Skills index
- `guidelines/frameworks.md`: install and integration guides for Next.js, Vite, Remix, and the zero-build CDN path
- `guidelines/accessibility.md`: focus rules, full keyboard map, contrast targets, per-component semantics
- `guidelines/governance.md`: scope, semver rules, when a component belongs, do/don't, breaking-change policy
- `guidelines/migration.md`: what to change before the next major, with before and after code and Guard's `--fix`
- `guidelines/compatibility.md`: migrating from another registry-based component set, and how compatibility is proven
- `guidelines/ecosystem.md`: how Meridian, Glamor and Design Tokens fit together
- `guidelines/bundle-size.md`: what each component adds to an app that installs `@efolusi/meridian` from npm (generated)
- `guidelines/tokens.md`: every token with its CSS name, light and dark value and use (generated)
- `guidelines/*.html`: the foundation specimen cards (colours, type, spacing, effects, theming, patterns, brand logo and voice), also on the [docs site](https://meridian.efolusi.com)

## Component library

Namespace: `window.EfolusiDesignSystem_4ffc3d`.

- `components/forms/`: Button, IconButton, Input, Textarea, Select (+Trigger, +Value, +Content, +Group, +Label, +Item, +Separator), NativeSelect (+Option, +OptGroup), Checkbox, RadioGroup (+Item), Switch, Slider, Combobox (+Value, +Trigger, +Clear, +Input, +Content, +List, +Item, +Group, +Label, +Collection, +Empty, +Separator, +Chips, +Chip, +ChipsInput), Radio, Questionnaire (+Progress, +Item, +Title, +Description, +Choices), NumberInput, InputOTP (+Group, +Slot, +Separator), ButtonTile (+Group), Toggle (+Group), ButtonGroup, InputGroup, Field (+Set, +Legend, +Group, +Content, +Label, +Title, +Description, +Separator, +Error), Label
- `components/display/`: Card, Badge, Tag, Avatar (+AvatarGroup), Kbd, Divider, Separator, Accordion, Link, Toolbar, TreeList, Item (+Group, +Separator, +Media, +Content, +Title, +Description, +Actions, +Header, +Footer), Collapsible, AspectRatio, ScrollArea, Carousel, Resizable, Timeline, Decor, DirectionProvider
- `components/navigation/`: AccountCard, Tabs, Breadcrumb (composable), Pagination, SegmentedControl, PageControl, Sidebar, SideNav, TopNav, TabBar, Steps, Menubar, NavigationMenu, SkipLink
- `components/feedback/`: Dialog, AlertDialog, ConfirmDialog, Toast (`Toaster` + `toast`), Tooltip, Alert, Banner, Progress, Spinner, Loader
- `components/data/`: composable Chart (Recharts 3), Table, Stat, Empty, Skeleton, BarChart, LineChart, DonutChart, Sparkline, KeyValueList, StatusDot
- `components/overlay/`: composable DropdownMenu, Popover, Drawer, Sheet, Command (+Dialog, +Input, +List, +Empty, +Group, +Item, +Shortcut, +Separator), ContextMenu, HoverCard (+Trigger, +Content), Portal
- `components/ai/`: Message (+Group, +Avatar, +Content, +Header, +Footer), MessageScroller (+Provider, +Viewport, +Content, +Item, +Button), Bubble, ChatMessage, PromptComposer, RichComposer, Reasoning, ToolCall, AgentRun, Task, Todo, Confirmation, Conversation, Citation (+SourceList), SourceCard, Suggestions, PromptSteps, SelectionQuote, Marker, ModelSelector, UsageMeter, FeedbackBar, DocumentCard, GeneratedImage, Sandbox, WebPreview, Player, Transcript
- `components/code/`: CodeBlock, Terminal, CopyField, Diff, Console, Exception, EnvList
- `components/files/`: Attachment (compound family), FileDrop, FileTile, FileTypeIcon
- `components/dates/`: Calendar (+DayButton), TimePicker; date pickers compose Calendar with Popover and Field
- `components/finance/`: PaymentCard
- `components/marketing/`: Hero, Section, Stage, FeatureCard, FeatureMatrix, IntegrationGrid, Counter, Marquee, Reveal, PostCard, Thread, LegalDocument, LanguageSwitch, ThemeToggle, SiteHeader, SiteFooter
- `components/icons/`: Icon (Lucide loader)

**Intentional additions** beyond the classic starter set: `Icon` (required wrapper for the copied Lucide SVGs), plus the data/overlay tier (Table, Stat, Drawer, …) sized to what the console, docs, and marketing kits actually use, and nothing speculative.

## Index

The layout is Meridian's own, organized by purpose: the system core stays at the root (that is the vendoring API and the compiler contract), the library and demo surfaces each get one shallow, self-describing directory, and the docs site consumes them all. Full rationale in `ARCHITECTURE.md`.

- `styles.css`: global entry; imports everything under `tokens/` (link this one file and the system is live)
- `registry.json`: source registry for compatible clients using `efolusi/meridian/<item>`
- `tokens/`: fonts.css, colors.css, typography.css, spacing.css, effects.css, base.css
- `assets/`: Meridian icon, horizontal light/dark lockups, favicon, brand board and social artwork; fonts/ (5 variable WOFF2 + OFL license texts); icons/ (127 curated SVGs + license)
- `_ds_bundle.js` + `_ds_manifest.json`: compiled component bundle and machine-readable manifest (generated by the DS compiler; see `ARCHITECTURE.md`)
- `components/<group>/`: the 144 components; each ships `.jsx` + `.d.ts` + `.prompt.md` + a group card HTML
- `blocks/`: 12 pre-composed sections to paste into a page
- `showcases/<app>/`: 8 example apps in plain JSX: agent, auth, console, docs, infra, tools, trader, website
- `starters/<journey>/`: 9 journeys to copy wholesale, each with linked pages and a consistent shell: marketing, auth, dashboard, app, docs, AI workspace, CRM, finance operations, and service desk
- `site/`: the docs website (home, docs, components, blocks, example apps, charts, themes, colors), plus `examples/` (the live demos), `registry.json`, and generated `registry/` install items
- `guidelines/`: foundation specimen cards + brand (design language), accessibility, forms, governance
- `hello.html`: a complete runnable page; open it in a browser to see the system working with nothing installed
- `skills/`: the agent skill entry point
- `packages/`: source workspaces for the standalone public tokens, icons, and Meridian Guard packages; publishable output is generated under each `dist/`
- `mcp/`: independently versioned Meridian registry server workspace
- `scripts/`: the generators and gates behind `npm run check`
- `tokens.json` (DTCG, copied from design-tokens by `scripts/sync_tokens.mjs`) + `tailwind.preset.js` (generated by `scripts/build_tokens.py`): design tokens for Style Dictionary, Figma Variables, and Tailwind
- `DESIGN.md`: the design decisions in one page, true of the code today, with the known gaps · `ARCHITECTURE.md`: how the pieces fit · `STYLEGUIDE.md`: contributor conventions · `CONTRIBUTING.md`: setup, component contract, PR checklist
- `CHANGELOG.md` · `RELEASING.md` · `SECURITY.md` · `SUPPORT.md` · `LICENSE` (Apache-2.0) · `THIRD_PARTY_NOTICES.md`

**Showcases vs starters:** showcases (`showcases/`) are rich screens written in plain JSX so you can lift code straight into a React app; starters (`starters/`) are self-contained multi-page journeys you copy wholesale. Four pairs intentionally cover the same category in both forms (console/dashboard, auth, website/marketing, docs); the AI workspace, CRM, finance operations, and service desk starters extend coverage into domain-specific enterprise workflows.

## License

Apache-2.0: free for commercial and personal use, modification, and redistribution. See `LICENSE`. Bundled fonts (SIL OFL 1.1) and Lucide-derived icons (ISC/MIT) keep their own licenses: `THIRD_PARTY_NOTICES.md`. The Meridian mark and the "Meridian"/"Efolusi" names are not covered by the Apache-2.0 grant. Don't use them to brand derived systems. Contributions welcome: `CONTRIBUTING.md`.
