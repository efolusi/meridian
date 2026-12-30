# Meridian design decisions

The one page an agent or a designer reads before touching Meridian, or a product built on it. It names the decisions in the order of the design-references checklist. Values live in the tokens (`tokens.json` and `tokens/*.css`, vendored from [efolusi/design-tokens](https://github.com/efolusi/design-tokens) at design-tokens v0.21.0); this file repeats some of them. `tests/design-md.test.mjs` reads every token name in code that is followed by a number and a unit (in a sentence, or in the first two cells of a table row) against `tokens/*.css`, and recomputes every contrast ratio, which carries the date it was computed. A number that does not sit next to its token name is held by review.

Every statement here is true of the code today, or it sits under Known gaps. A statement that a check holds names the check; a statement with no check is held by review only. Where `guidelines/brand.md` and the code disagree, this file says what the code does and names the row. "Today" always means the code. The test fails when a token named here does not exist, when a token value or a ratio written here no longer matches the tokens, when a path named here is missing, or when a ratio has no date.

Longer rules: [guidelines/brand.md](guidelines/brand.md) (language), [guidelines/theming.md](guidelines/theming.md), [guidelines/motion.md](guidelines/motion.md), [guidelines/accessibility.md](guidelines/accessibility.md), [guidelines/breakpoints.md](guidelines/breakpoints.md), [guidelines/patterns.md](guidelines/patterns.md), [guidelines/forms.md](guidelines/forms.md), [STYLEGUIDE.md](STYLEGUIDE.md).

## Overview

Meridian is warm, quiet and exact. Warm paper in light, warm charcoal in dark, one copper accent, structure drawn by hairlines, motion that confirms an action. It is a tool for people who work in it all day, so it says little and does what it says.

It is not a cool grey enterprise kit and it is not decorative. Nothing in the product UI uses emoji, Title Case or a bounce.

Meridian is the web half. [Glamor](https://github.com/efolusi/glamor) is the native half. Both read [design-tokens](https://github.com/efolusi/design-tokens). Glamor keeps its own native scales for radius, control height and type size (GL91, see Known gaps).

## Colors

One neutral ramp (`--sand-25` to `--sand-950`), one brand ramp (`--brand-50` to `--brand-950`), one copper ramp (`--copper-300` to `--copper-600`), a few single stops (`--cream-50`, `--peach-200`, `--caramel-500`, `--cocoa-700`, `--cocoa-900`, `--cocoa-950`), four status families (success, warning, danger, info) and five chart colors (`--chart-1` to `--chart-5`). Components read a role, not a ramp stop. Only roles are remapped in dark.

Every ratio below is the WCAG contrast of the token against `--surface-page`, computed from the token values on 2026-12-01 (not read from a browser). The test recomputes each row from `tokens/colors.css`.

### Brand and accent

| Role | Token | Use |
|---|---|---|
| Accent | `--accent` (copper in both themes) | The fill of the one primary action per view. `--accent-hover` and `--accent-active` for its states, `--accent-contrast` for the label on it. brand.md says primary actions use espresso ink `--brand-950`; the code paints `.ef-btn--primary` with `--accent` (MD174, open). Today: copper. |
| Accent edge | `--accent-edge` | Every shape drawn in the accent: the edge of the primary button, a check mark, a switch that is on, a progress fill, a tab underline. The accent fill alone is under 3:1 on the light page. |
| Accent as text | `--text-link`, `--text-link-hover` | Links. A link in running text keeps its underline. |
| Quiet accent | `--accent-subtle`, `--accent-subtle-border`, `--accent-subtle-fg` | Selected rows, soft emphasis. |
| Decoration only | `--accent-warm`, `--accent-soft` | Never the edge of a control. |
| Accent word | `--accent-word` | The accent-coloured word of a heading. An alias of `--accent-edge`, defined in `tokens/base.css`. |
| Focus | `--focus-ring`, `--focus-ring-danger` | Two layers: a 2px gap in the surface colour, then a 2px band (`--focus-ring-color`). |
| Focus on a field | `--focus-ring-field`, `--focus-ring-field-danger` | One line: the field's border turns `--focus-ring-color` (or `--status-danger-solid`) and a flush 1px ring thickens it, no gap (`tokens/base.css`). |

Measured against the page, 2026-12-01:

| Token | Use | Light | Dark |
|---|---|---|---|
| `--accent` | The primary fill | 2.63 | 6.49 |
| `--accent-edge` | Every accent shape | 4.43 | 6.49 |
| `--focus-ring-color` | The focus band | 6.88 | 8.16 |

### Surfaces

Hierarchy comes from surface steps and hairlines, not from shadows. Ratios are against `--surface-page`, computed 2026-12-01.

| Token | Use | Light | Dark |
|---|---|---|---|
| `--surface-page` | The page. brand.md says `--sand-50`; the tokens say `--sand-25` (MD175, open). Today: `--sand-25`. | 1.00 | 1.00 |
| `--surface-subtle` | A quiet fill: a message bubble, a citation, a pressed card | 1.02 | 1.04 |
| `--surface-sunken` | A well inside a card; the hover fill for quiet controls (`--state-hover-on-card`). In dark it is lighter than the card (MD165, open). | 1.06 | 1.22 |
| `--surface-card` | Cards, panels, fields (`--surface-panel` has the same value) | 1.03 | 1.10 |
| `--surface-elevated` | A raised card (`Card elevated`, the floating `Sidebar` panel) | 1.03 | 1.20 |
| `--surface-brand` | `Section tone="band"` and the `brand` Button. brand.md says cocoa `#482818`; the tokens say a light peach in light and a deep brown in dark (MD184, open). | 1.16 | 1.21 |
| `--surface-inverse` | An inverse panel, full bleed, with `--text-inverse` | 16.74 | 16.76 |
| `--surface-code` | Code blocks | 18.22 | 1.07 |
| `--surface-stage` | The ground behind a large drawing (`Stage`); the drawing takes only `--illustration-*` | 1.16 | 1.08 |
| `--tone-band-dark-fill` | The raised panel of `Section tone="band-dark"`, dark in both themes; `shadow.lg` draws its edge on the dark page | 14.05 | 1.05 |
| `--surface-track` | The empty track of a progress bar or a switch, and the flat disabled primary Button | 1.24 | 1.40 |

A card in a list keeps `--surface-card`. At most two background colours in one view.

### Text

Ratios against `--surface-page`, computed 2026-12-01. `--text-disabled` is a disabled label and is exempt from the minimum.

| Token | Use | Light | Dark |
|---|---|---|---|
| `--text-primary` | Headings and body | 16.74 | 15.39 |
| `--text-secondary` | Supporting text | 7.63 | 10.43 |
| `--text-muted` | Hints, captions, meta | 5.83 | 6.67 |
| `--text-link` | Links and the accent as text | 6.88 | 8.16 |
| `--text-link-hover` | A link under the pointer | 9.76 | 9.55 |
| `--text-disabled` | Disabled labels only | 2.20 | 3.51 |

Also: `--text-inverse` and `--text-inverse-muted` on `--surface-inverse`; `--text-on-brand` on a brand band; `--text-on-media` on a photo. Primary, secondary and muted hold 4.5:1 on the page, card and sunken surfaces in both themes (check: `scripts/check_contrast.py`).

### Borders

Ratios against `--surface-page`, computed 2026-12-01.

| Token | Use | Light | Dark |
|---|---|---|---|
| `--border-default` | A card, a divider. Decoration, exempt from contrast minimums. brand.md says `--sand-200`; the token is a separate value (MD176, open). Today: the token. | 1.17 | 1.40 |
| `--border-strong` | A stronger divider. Decoration. | 1.50 | 1.63 |
| `--border-hover` | A card or tile border on hover. Only `Badge` reads it today; `Card` reads a ramp stop instead, and in dark that is lighter, not darker (MD181, open). | 2.20 | 3.51 |
| `--border-control` | The outline of something you operate: a field, a checkbox, the secondary Button. | 3.30 | 3.72 |
| `--border-control-hover` | The same outline under the pointer. | 7.10 | 7.74 |

A border that carries state alone (an error outline, a selected row) uses a colour of 3:1 or more: `--danger-600` or `--accent-edge`.

### Status

Each family has a tint (`--success-100`), a border (`-300`), a text and solid colour (`-600`; danger text is `-700`), a label colour on the solid (`-contrast`) and a text colour for dark grounds (`-on-dark`). Components also read the role names `--status-success-bg`, `-border`, `-text`, `-solid` and `-on-solid`, the same for warning, danger and info. The tokens carry four families; components use three (`Alert` takes default, success, warning and danger). brand.md says three trios (MD186, open). Meaning is fixed: success is done or healthy, warning needs attention, danger is failed or destructive. Status is never colour alone: Badge has text, Alert an icon, Progress a value.

### Severity

Findings, alerts and risk use their own scale, never the status families: a "high" finding drawn in `--danger-600` cannot be told from "critical". Six levels, `critical`, `high`, `medium`, `low`, `info` and `unrated`, each with three parts named after the level: a solid for a mark (a chart band, a dot, a bar), and a ground with a text colour for a chip. For `high` they are `--severity-high-solid`, `--severity-high-bg` and `--severity-high-text`. They are defined for light, dark and both increased contrast modes in `tokens/colors.css`, and the Tailwind preset maps them (`bg-severity-high-bg`). Design-tokens tests each solid at 3:1 or more on the page, card and sunken ground, each chip text at 4.5:1 or more on its own ground, and the solids apart under colour-vision simulation ([docs/severity.md](https://github.com/efolusi/design-tokens/blob/v0.21.0/docs/severity.md)). A severity is never colour alone: the chip carries the level's name.

### Dark

Dark is a second mapping of the same roles, never a second set of ramp stops. `[data-theme="dark"]` re-points surfaces, text, borders, the accent group, status and the focus ring. With no `data-theme`, the OS decides (`prefers-color-scheme`). `prefers-contrast: more` has its own table in both themes. Both themes are covered by the visual baselines and the axe runs.

## Typography

| Family | Token | Use |
|---|---|---|
| Bricolage Grotesque | `--font-display` | h1 to h4, page titles, display moments |
| Figtree | `--font-sans` | Everything else |
| JetBrains Mono | `--font-mono` | Code, keys, tabular figures |

All three are self-hosted variable fonts (`assets/fonts/`). Each token carries its fallback stack.

Sizes are `--text-4xs` (9px) to `--text-7xl` (76px), 14 steps; the steps in between are `--text-3xs` 10px, `--text-2xs` 11px, `--text-xs` 12px, `--text-sm` 13px, `--text-md` 14px, `--text-lg` 16px, `--text-xl` 18px, `--text-2xl` 21px, `--text-3xl` 26px, `--text-4xl` 34px, `--text-5xl` 44px, `--text-6xl` 60px. brand.md says the minimum is 12px (MD179, open). Today: the tokens go down to 9px, many components read `--text-2xs` (11px), and a few set 8px (`FileTypeIcon`), 9px, 9.5px, 10px or 10.5px as a literal.

Weights: `--weight-regular` 400, `--weight-medium` 500, `--weight-semibold` 600, `--weight-bold` 700, `--weight-display` 560. brand.md and the docs state the display weight three ways (MD178, open). Leading: `--leading-tight` 1.1, `--leading-snug` 1.25, `--leading-normal` 1.5, `--leading-relaxed` 1.65. Tracking: `--tracking-display` -0.025em, `--tracking-tight` -0.01em, `--tracking-wide` 0.06em; brand.md says display tracking is -0.02em (MD177, open). Today: the tokens.

What is fixed today (`tokens/base.css`):

| Role | Rule |
|---|---|
| Body of the UI | `--text-md` (14px), `--leading-normal`, `--font-sans` |
| h1 to h4 | `--font-display`, `--tracking-display`, `--leading-snug`, no margin; size and weight come from the component or the page |
| Page title (`.ef-page-title`) | `clamp(--text-3xl, 4vw, --text-4xl)`, `--weight-bold`, `--leading-tight`, balanced |
| Hero title (`Hero`) | `clamp(--text-5xl, 4.2vw, --text-6xl)`, `--weight-bold`, `--leading-tight` |
| Fields on a phone | 16px at 767px and narrower, so iOS does not zoom on focus (MD86) |
| Eyebrow | `SectionHead` eyebrow (`.ef-section-head__eyebrow`): 12px, `--font-mono`, medium, `--tracking-wide`, uppercase. Other uppercase labels differ (MD180, open). |
| Numbers in metrics | `Stat` value is `--font-mono`; brand.md asks for tabular mono in tables too, held by review |

Sentence case everywhere. Weight before size for emphasis. Components still set some raw weights beside the weight tokens, and no table ties display, page title, h1 to h4, lead, body, label, caption and code to size, weight, leading and tracking in one place (MD166, DT33, see Known gaps).

## Layout

- **Spacing:** a 4px base, `--space-1` (4px) to `--space-32` (128px), plus `--space-0-5` (2px). Components take a gap from a space token, except one 1px list gap (`TreeList`).
- **Container:** `--container-max` 1200px, `--container-text` 720px (the widest running text).
- **Controls:** `--control-h-xs` 24px, `--control-h-sm` 28px, `--control-h-sm-plus` 32px, `--control-h-md` 36px, `--control-h-md-plus` 40px, `--control-h-lg` 44px, `--control-h-xl` 52px. `data-density="compact"` lowers each. On a coarse pointer every control up to `--control-h-lg` is `--tap-min` (44px), compact or not.
- **Label and icon:** the gap is `--gap-label-icon` (8px), or `--gap-label-icon-sm` (4px) in Badge, Button `xs` and Link (both in `tokens/base.css`; check: `scripts/check_label_icon_gap.mjs`, run in CI).
- **Rhythm:** `--space-4` (16px) to `--space-6` (24px) inside a card, `--space-6` (24px) between blocks in an app, `--space-24` (96px) or more between marketing bands (stated in brand.md, held by review).
- **Sidebar:** `--sidebar-width` 256px, `--sidebar-width-icon` 48px.
- **Columns and gutters:** none. The library has no grid component; pages place their own (MD167, open).

## Elevation

| Level | Treatment | Use |
|---|---|---|
| 0 Flat | No border, no shadow | Page, text, footers |
| 1 Hairline | `--surface-card` and a 1px `--border-default` | Every `Card` at rest |
| 2 Raised | `--surface-elevated` and `--shadow-elevated`; in dark a 1px ring and a lit top edge, in light a soft shadow | `Card elevated`, the floating `Sidebar` panel |
| 3 Floating | `--shadow-md` | `DropdownMenu`, `ContextMenu`, `Popover`, `HoverCard`, `Select` and `Combobox` lists |
| 3 Floating, large | `--shadow-lg` | `Toast`, `FeatureCard`, `RichComposer` |
| 4 Overlay | `--shadow-xl`; `--overlay-scrim` behind the modal | `Dialog`, `AlertDialog`, `Drawer` and `Sheet`. `Drawer` and `Sheet` are built on `Dialog`, so they take its scrim and shadow; both give their panel a glass fill with blur. |
| Focus | `--focus-ring` | Any focused control |

In dark, `--shadow-sm`, `--shadow-md` and `--shadow-lg` start with a 1px ring, because a black shadow cannot show on a near-black page. Under `prefers-contrast: more` the raised ring turns stronger and glass turns opaque.

Blur: brand.md says sticky headers only. The code uses `backdrop-filter` in `ContextMenu`, `Drawer`, `DropdownMenu`, `HoverCard`, `Popover`, `Sheet` and `GeneratedImage`, and in the `ef-glass--blur` class (the sticky `TopNav` and the `TabBar`). `prefers-reduced-transparency` and `prefers-contrast: more` turn glass opaque. Glass strength is `--glass-strength` (MD183, open).

Gradients: brand.md says none. Eight components keep one (a fade, a scrim, a scroll edge, the `Decor` patterns, an opt-in `Skeleton` shimmer, the `Loader` shimmer, an upload bar); decorations stay (MD170, open). `tokens/base.css` adds two more on every glass surface: `.ef-glass` has a `linear-gradient` sheen and `.ef-glass-field` three `radial-gradient`s. Inner shadows: brand.md says none; `SegmentedControl` and `Command` use one that is not a 1px ring (MD187, open).

## Shapes

| Token | Value | Takes |
|---|---|---|
| `--radius-xs` | 4px | Checkboxes, `Kbd`, tab and chart marks |
| `--radius-xs-plus` | 6px | `Tooltip`, `Toolbar`, small chips |
| `--radius-sm` | 10px | Buttons and fields, menu items |
| `--radius-md` | 16px | Cards, popovers, menus, hover cards, toasts, and fields under `data-shape="pill"` |
| `--radius-lg` | 22px | `Dialog`, `AlertDialog`, `Drawer` |
| `--radius-xl` | 28px | `FeatureCard` |
| `--radius-full` | 999px | Avatars, dots, pills |

brand.md says 22px for all overlays; popovers, menus, hover cards and toasts take `--radius-md` (MD185, open). `data-shape="pill"` on `<html>` or `<body>` makes everything you press a pill (`--press-radius`) and every text field 16px (`--field-radius`). Do not force `.ef-btn { border-radius }`. A raw pixel radius in a component fails `tests/radius-tokens.test.mjs`.

## Components and states

144 components and one shared runtime file under `components/`, in 13 groups (ai, code, data, dates, display, feedback, files, finance, forms, icons, marketing, navigation, overlay). Each component ships `.jsx`, `.d.ts`, `.prompt.md` and a specimen in its group card.

**Variant axes:** `variant` (visual style), `size` (scale), `tone` (semantic colour). The values a component takes are the unions in its own `.d.ts`; this file holds no per-component list of them (`tests/props-one-source.test.mjs` fails a `size` or `tone` list written here). Component data keeps its own name: Toast `type`, Terminal line `type`, FileTile `kind`. Never `color` for a visual axis. A numeric `size` means pixels. Button variants: `default`, `primary`, `secondary`, `ghost`, `link`, `danger`, `brand`, `band`. One primary action per view; never two ink buttons side by side.

**States an interactive component answers** (not every component draws every one yet; MD169):

| State | Rule |
|---|---|
| Rest | Role tokens only |
| Hover | A fill step (`--surface-sunken`) or a border step (`--border-hover`), only inside `@media (hover: hover)`, so a tap never leaves a fill. brand.md says cards darken their border (MD181, open). |
| Focus | `:focus-visible` and `--focus-ring`, never removed. `tokens/base.css` draws it on every focusable element with a 2px outline in the band colour over the band, so an element's own box-shadow cannot hide it, with a fallback (`scripts/check_focus_ring.mjs`); forced colors draws a 2px `Highlight` outline (`tests/md78-forced-colors-focus.test.mjs`) |
| Active | `transform: scale(var(--motion-press))`, with `--motion-press` 0.98; the page sizes of `Button` read `--motion-press-page` 0.96. Today six component files read it: `Button`, `IconButton`, `Checkbox`, `Radio`, `Input` and `PromptComposer`; other controls have no press scale. |
| Disabled | Dimmed and not clickable. Most controls dim to .45, some to .5, .4, .55 or .35. The primary Button is flat and neutral (`--surface-track` fill, `--text-muted` label), and a loading primary keeps full strength. `--opacity-disabled` (0.3) is in the tokens and no component reads it (MD168, open). |
| Loading | `Button loading`: the spinner replaces the icon, the label stays, the button disables |
| Error | A field shows `FieldError` under it; a region shows `Alert` or `Banner`; the copy says what happened and how to fix it |
| Empty | `Empty` leads with the action, not the absence |

Which component for loading, empty, error and destructive moments: [guidelines/patterns.md](guidelines/patterns.md). Validation timing: [guidelines/forms.md](guidelines/forms.md). No table yet shows every state of every core component (MD169).

**Motion:** `--dur-fast` 120ms, `--dur-base` 200ms, `--dur-slow` 250ms; `--dur-modal` 400ms only for a modal, drawer or panel arriving; `--dur-loop` and `--dur-loop-slow` for loops. `--ease-enter` for enters, exits and state changes; `--ease-emphasised` only on the Switch thumb (`tests/md125-ease-emphasised.test.mjs` fails any other use). Under `prefers-reduced-motion` travel and scale turn off and the longer durations fall to `--dur-fast` (checks: `scripts/check_motion.mjs`, `scripts/check_reduced_motion.mjs`).

**Icons:** the curated Lucide set in `assets/icons/`, drawn by the `Icon` component. 16px inline, 20px in navigation and lists, 24px for features. No icon font, no emoji.

## Do and Don't

| Do | Held by |
|---|---|
| Read roles (`--surface-card`, `--text-muted`), never hex | `scripts/check_token_adherence.py` (a ratchet: a file may not gain a raw colour) |
| Draw structure with hairlines; give a shadow only to what floats | review |
| Keep one primary action per view | review |
| Put hover fills inside `@media (hover: hover)` | review |
| Pair every status colour with text or an icon | review, axe |
| Write buttons as verbs, sentence case: "Save changes" | review |
| Take every duration and curve from the motion tokens | `scripts/check_motion.mjs` |
| Set field text to 16px at 767px and narrower | `tests/md86-phone-control-text.test.mjs` |
| Rename cleanly and update every caller in the same change | review |

| Don't | Held by |
|---|---|
| Use a raw hex in a component | `scripts/check_token_adherence.py` |
| Read a ramp stop (`--sand-400`) in a component | `tests/no-raw-ramp-tokens.test.mjs` fails a file above its count in `scripts/ramp_allowlist.json`; the listed files still read one (MD171, open) |
| Add a gradient as a surface or fill, an emoji, Title Case or ALL CAPS body text (gradient exceptions: MD170) | review |
| Remove the focus ring or set `outline: none` without a replacement | axe, review |
| Use `transition: all` or a bounce | `tests/md125-ease-emphasised.test.mjs` for the curve; `transition: all` by review |
| Force `.ef-btn { border-radius }`; use `data-shape` or `--press-radius` | review |
| Name a local helper like a DS export (`Card`, `Stat`) | `tests/apps-ds-name-collisions.test.mjs` |
| Keep an alias, a shim or a deprecation note for a renamed prop or token | review |

## Responsive behavior

The viewport scale is four named steps. `scripts/breakpoints.mjs` is the source, `tests/breakpoints-named.test.mjs` fails a width that is neither on the scale nor an own edge with a reason, and [guidelines/breakpoints.md](guidelines/breakpoints.md) says what sits on each step. CSS cannot read a custom property inside a media query, so a width stays a number in the stylesheet: a step is `min-width: W` and the width just below it is `max-width: W - 1`.

| Step | Width | Reads as |
|---|---|---|
| xs | 480px | A narrow phone: the `Dialog` footer buttons sit in a row from here |
| sm | 640px | A large phone, a small tablet |
| md | 768px | A tablet in portrait: `Sidebar` becomes a sheet, text controls are 16px below it |
| lg | 1024px | A small laptop |

Own edges that predate the scale keep their width, with the reason in `guidelines/breakpoints.md`: `Alert` 559, `Toast` 599, `AlertDialog` 520, `Hero` 640, `SiteFooter` 640, `SiteHeader` 859 (and each live site's own fold in `site-header-folds/`), `TabBar` 719 and 720, the landing page and the shared 404 page.

- **Touch:** on a coarse pointer every control up to `--control-h-lg` is 44px (`--tap-min`). Hover fills and reveals sit inside `@media (hover: hover)` (`tests/hover-reveal-touch.test.mjs` for the five hover reveals).
- **Type:** page and hero titles scale with `clamp()` between two `--text-*` steps; on a phone only text controls change size (16px below 768px).
- **Density:** `data-density="compact"` for dense tools; a coarse pointer overrides it.
- **Width of text:** `--container-text`.

Not yet decided: a column and gutter rule, image behaviour across steps, and whether the own edges move onto the scale (MD167, open; DT34 moves the values into design-tokens).

## Iteration guide

1. Open an RFC issue (`.github/ISSUE_TEMPLATE/rfc.md`) before a new component or an API change.
2. Put a new value in design-tokens first: change it there, tag it, then run `node scripts/sync_tokens.mjs <tag>`. Never edit `tokens/colors.css`, `tokens/typography.css`, `tokens/spacing.css` or `tokens/effects.css` here. `tokens/base.css`, `tokens/layers.css` and `tokens/fonts.css` are Meridian's own.
3. Style with roles. If no role fits, ask design-tokens for a role; do not reach for a ramp stop.
4. Ship the four files: `.jsx`, `.d.ts` (every prop documented), `.prompt.md`, and a specimen in the group card showing every variant and state.
5. Recompile the bundle (`node scripts/build_bundle.mjs`). A source-only component edit ships stale behaviour.
6. Run `npm run check`, then open `site/_smoke.html`.
7. Look at a new component in place beside its siblings, in light and dark, before it merges.
8. A breaking change is a clean rename: update every caller, mark it Breaking in `CHANGELOG.md`, add before and after code to `guidelines/migration.md`.
9. When a token, a rule or a measurement in this file changes, change this file in the same pull request; `tests/design-md.test.mjs` fails the ones it can read.

## Known gaps

Each row is in the Meridian gaps file; the id is the place to look.

Defects in the design system itself:

- `--surface-sunken` is lighter than `--surface-card` in dark, so the name points the wrong way (MD165; DT37 in design-tokens). The ladder above shows it: 1.22:1 against 1.10:1 on 2026-12-01.
- One disabled rule is missing (MD168; waits on DT35 and DT37 and on owner answers).
- No type hierarchy by role, and raw font weights in components (MD166; DT33).
- The viewport scale is partly done: a column and gutter rule, image rules and the own edges are open (MD167; DT34).
- Skeleton and Loader: Meridian has a shimmer, Glamor has none; one rule for both is open (MD172; GL90).
- Gradients in eight components against brand.md (MD170).
- Components still read ramp stops, held down by a ratchet and not yet at zero (MD171).
- No state matrix per core component (MD169).
- The accessibility target is stated three ways (MD173).

Where `guidelines/brand.md` and the code disagree (each its own row; the code is the truth today and brand.md changes, except where the row says otherwise):

- Primary action colour (MD174), page colour (MD175), card border (MD176), display tracking (MD177), display weight (MD178), smallest text (MD179), eyebrow (MD180), card hover border (MD181), quiet hover fill (MD182), blur (MD183), brand band colour (MD184), overlay radius (MD185), status families (MD186) and inner shadows (MD187).
- `skills/SKILL.md` repeats the espresso primary action of brand.md and moves with MD174.

Testing and coverage:

- Group visual baselines run at 1280px wide only (MD154).
- Overlays and menus are covered by jsdom tests; a real-browser keyboard test is the open row (MD153).
- No shared email layout (MD159).
- Glamor keeps its own radius, control and type scales (GL91).
