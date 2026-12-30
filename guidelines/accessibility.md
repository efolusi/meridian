# Accessibility

The target is WCAG 2.2 AA. One house rule is stricter: on a coarse pointer a control is at least 44px (`--tap-min`), where 2.2 AA asks for 24px (2.5.8). `scripts/a11y.mjs` runs axe with the 2.0, 2.1 and 2.2 rules at A and AA. The rules, per concern:

## Focus
- Every focusable element shows the two-layer opaque ring (`--focus-ring`: a 2px `--focus-ring-offset` surface layer under a 2px `--focus-ring-color` band, `#7A4E2B` in light and `#DBA582` in dark) via `:focus-visible`. Never remove it; never replace it with color alone. Every focusable element a page writes itself (a link, a button, a field, a `summary`, an element with `tabindex="0"`) gets the ring from `tokens/base.css`: `box-shadow: var(--focus-ring)` and a 2px outline in `--focus-ring-color` at a 2px offset over the band of the ring, with fallbacks when the tokens are missing, at zero specificity so a component's own rule wins. A page needs no `:focus-visible` rule of its own and should delete the one it has; the outline keeps a ring when the element's own `box-shadow` replaces the base one, and forced colours paint it. `scripts/check_focus_ring.mjs` walks it in light, dark, more contrast and forced colours. A component that turns the outline off draws the ring in the same rule or on its group or row, and `tests/focus-indicator-kept.test.mjs` lists each one with the rule that draws its ring.
- A field (Input, Textarea, Select, NativeSelect, InputGroup, NumberInput, Combobox chips) draws one focus line instead: its border turns `--focus-ring-color` and `--focus-ring-field`, a flush 1px ring with no gap, thickens it; an inner divider takes the ring colour too. The band colour keeps its 3:1 on the page in light and dark. Buttons and links keep the gap.
- Focus order follows DOM order. Dialogs and Drawers trap focus while open and return it to the trigger on close.
- `tokens/base.css` ships one forced-colors rule: a 2px `Highlight` outline, offset 2px, on every `:focus-visible`, with `!important`. Forced-colors mode (Windows High Contrast) drops `box-shadow`, which is how components draw `--focus-ring`, so without it a focused control could show no ring (WCAG 2.4.7). The rule was already unlayered, so it already beat every component's `outline: none`; the `!important` matters against a product's own unlayered rules, such as its `outline: none`. Components do not restate it. Do not write an `!important` outline in a component or in product CSS: an important rule in a layer beats this unlayered one. A forced-colors block of your own must not turn the outline off.

## Keyboard map
- `Tab` / `Shift+Tab`: move between controls
- `Enter` / `Space`: activate buttons, toggle checkboxes/switches
- `Esc`: closes Dialog, Drawer, Menu, Popover, and CommandDialog (all built in)
- `↑ ↓`: navigate Menu and Command items; `Enter` selects
- `← →`: Tabs and SegmentedControl options; Slider value (native)
- `⌘K`: a common trigger for CommandDialog (document the hint with `Kbd`)

## Contrast (light and dark)
- Body text ≥ 4.5:1: `--text-primary`, `--text-secondary`, and `--text-muted` all pass on page, card, and sunken surfaces in both themes; status `*-600` foregrounds pass on their `*-100` tints and on white.
- Hairline borders (`--border-default`, `--border-strong`) are decorative structure and are exempt from contrast minimums. Any border that conveys state on its own (an error outline, a selected row) must use a ≥3:1 color such as `--danger-600` or `--accent-edge`; the hairline tokens do not qualify, and neither does `--accent` in light (copper, 2.47 to 2.72:1 on the surfaces).
- Status is never color-only: Badge pairs color with text, Alert with an icon, Progress with a value. StatusDot always carries its state as text: visually hidden ahead of the label when one is present ("Error: API"), or as the accessible name of the dot itself when there is none; override the wording with `stateLabel`.

## Semantics baked into components
- Icon: `aria-hidden` unless `title` given (then `role="img"`)
- IconButton: `label` prop is required → `aria-label` + `title`
- Dialog/Drawer: `role="dialog" aria-modal="true"`; Alert: `role="status"`; Toast uses one polite live region on `Toaster`.
- Tabs: `role="tablist"/"tab"` + `aria-selected`; Switch: `role="switch"`
- Table: real `<table>` semantics; Pagination: `aria-current="page"`
- Skeleton is decorative; pair with visually-hidden "Loading…" when it replaces content

## Motion
- Durations cap at 250ms (`--dur-slow`) and convey state only; `--dur-modal` (400ms) is for a modal, a drawer or a panel arriving. Under `prefers-reduced-motion` the tokens swap themselves (base, slow and modal become the fast fade, shifts are 0, the enter scales are 1, `--ease-emphasised` becomes `--ease-standard`), so a component that uses the tokens needs no query of its own. If you add larger motion, gate it behind `prefers-reduced-motion`.
- `tokens/base.css` ships a global `prefers-reduced-motion: reduce` guard that stills every animation, including component-injected CSS: the duration is near zero and a loop runs once. Loops that signal loading are the exception (MD122): a Spinner, the Button spinner, a Skeleton, the Table loading rows, a Loader and an indeterminate Progress keep running at their own duration (`--dur-spin`, 800 ms, on a linear curve for the spinners), because a frozen spinner reads as a hung page; `guidelines/motion.md` lists them. Under reduce the Skeleton shimmer, the Table loading rows, the shimmer Loader and the Attachment title while it uploads or processes do not sweep: each pulses its opacity in place over `--dur-loop-slow` (1.6 s), so nothing travels and nothing goes still. Transitions are not forced: the duration tokens swap to the 120 ms fade, so a change of state still reads. An overlay entrance (Drawer, Sheet, Dialog, Toast, popovers, menus) fades in over that 120 ms: inside its own reduce media query it sets `--ef-motion-guard: var(--dur-fast)` and `animation-name: ef-reduce-fade` (opacity only, defined once in `tokens/base.css`). Only entrances set `--ef-motion-guard`, to at most `--dur-fast`; a consumer must not set it on a loop.

## Component keyboard contracts (verified in-browser)
- Dialog, Drawer, ConfirmDialog: focus moves in on open, Tab and Shift+Tab wrap inside, Escape closes, focus returns to the invoker; panels carry `aria-labelledby`/`aria-describedby`.
- Menu, Popover: triggers are keyboard-operable with `aria-haspopup`/`aria-expanded`; Menu opens focused with `↑ ↓ Home End` navigation, Escape restores the trigger.
- Command: `role="combobox"` input with `aria-controls` and `aria-activedescendant` over a `listbox` of options; arrows scroll the active option into view. CommandDialog adds modal focus trapping, Escape dismissal, and focus restoration.
- Calendar: `role="grid"` with labelled columnheaders, per-day full-date labels, `aria-selected`/`aria-current`, and `← → ↑ ↓ Home End PageUp PageDown` navigation. When composed inside Popover as a date picker, opening moves focus into the grid and closing restores the trigger.
- Tabs: roving tabindex, `← → Home End` move focus and selection together.
- Tooltip links to its trigger via `aria-describedby` and dismisses on Escape; HoverCard is a non-modal panel (no dialog role) and dismisses on Escape.
- **NumberInput**: native-adjacent spinbutton: a text input with `inputmode="decimal"` (no `role="spinbutton"`) plus two stepper buttons labelled "Increase" / "Decrease". **ArrowUp/ArrowDown** step by `step`, **Shift+Arrow** by 10× `step`, **Home/End** jump to `min`/`max` when finite. Blur commits: parse → clamp to the rails → snap to the step grid; an emptied field commits `null`. Steppers sit outside the tab order (`tabindex="-1"`, arrows are the keyboard path) and disable at the rails.
- **Calendar (range mode)**: identical `role="grid"` keyboard contract as single mode (arrows move a day/week, Home/End week edges, PageUp/PageDown months); both range ends carry `aria-selected="true"`, in-between days `aria-selected="false"` with a visual band only.
- **Calendar (range picker composition)**: pair `mode="range"` with Popover and a labelled trigger. Opening moves focus into the grid on the open end of the range; the pick that completes the range may close the popover and restore the trigger; Escape closes without selecting.
- **TimePicker**: APG combobox-with-listbox: input is `role="combobox"` with `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, and `aria-activedescendant` tracking the highlighted `role="option"`; ArrowDown/ArrowUp move the highlight (ArrowDown opens when closed), Enter picks the highlighted slot, Escape closes and reverts typing; a typed valid time commits on blur.

Full keyboard coverage across overlays: DropdownMenu, ContextMenu, and Menubar support arrow-key navigation, Home/End, and single-character typeahead; Menubar adds Left/Right between menus and Down to open.

## Browser support and RTL

**Supported:** the last two versions of Chrome, Edge, Safari and Firefox. The
system uses `color-mix()`, `light-dark()` (Chart theme colours), `:focus-visible`, CSS custom properties and
`position: fixed` overlays; all are available across that range. The zero-build
CDN path additionally depends on React 18 UMD builds, because React 19 dropped UMD, so
that path is pinned to 18 while the npm build tracks `react >= 18`.

**RTL layout is implemented, but the cross-browser support claim remains
provisional in 1.x.** Set `dir="rtl"` on the document and wrap the app in
`<DirectionProvider direction="rtl">`. Tabs, Menubar, Calendar,
Resizable, PromptSteps and Carousel mirror their horizontal behavior. Semantic
component spacing, alignment, borders and insets use logical properties; a
static gate admits physical coordinates only for reviewed geometry such as
viewport-positioned overlays, chart points and explicitly left/right drawers.
The browser smoke renders every demo in both directions, and representative
forms, navigation, display and overlay screens have been visually reviewed in
light and dark themes.

**What was tested across engines (November 2026).** `site/_smoke.html?dir=rtl`
and `?dir=ltr` rendered all 140 demos with a clean console in each engine below.
A probe then stepped the Carousel, pressed the arrow keys on Slider and Tabs,
opened DropdownMenu, Popover, HoverCard, Select, Combobox, Menubar and TimePicker
to compare each panel's edges with its trigger, and pixel-compared every demo
group against Chromium.

| Engine | Playwright 1.65 | Playwright 1.48 (the CI image) |
|---|---|---|
| Chromium | 158.0, on macOS 27 and Linux | 130.0, on Linux |
| WebKit (Safari's engine) | 27.2, on macOS 27 and Linux | 18.0, on Linux |
| Firefox | 159.0, on Linux | 131.0, on Linux |

Edge renders with Chromium, so the Chromium rows stand in for it; Edge itself
was not opened. Layout, overlay placement, scroll direction and the Tabs arrow
keys matched Chromium in every engine. The pixel differences were font
anti-aliasing, plus MessageScroller rows that Firefox leaves unpainted in an
off-screen element capture (`content-visibility: auto`; they render on
screen). The pass found two component bugs, both fixed: Carousel jumped
back to the first slide on its second step in RTL (every engine), and a
two-thumb Slider drew its thumbs away from the ends of the fill (every engine,
both directions). WebKit also stepped a native range the wrong way in RTL; Slider
now handles Left and Right itself. To repeat a run:
`BASE=http://127.0.0.1:8000 SMOKE_BROWSER=firefox DIRECTION=rtl node scripts/smoke_headless.mjs`
(`SMOKE_BROWSER` is `chromium`, `firefox` or `webkit`; CI still runs Chromium only).

**Still open before calling RTL fully supported**
([#75](https://github.com/efolusi/meridian/issues/75)): Safari itself on macOS
and iOS (Playwright's WebKit is the same engine, not the shipped browser),
Firefox on macOS (Playwright's Firefox would not start on the macOS 27 test
host), the release just before the current one in each browser (the 1.48
builds are older than that), and touch input.

**Reduced motion** is honoured globally in `tokens/base.css`: under
`prefers-reduced-motion: reduce` every animation that is not a loading loop is collapsed to 0.01ms with
`!important`, a loop runs once, and scroll-behavior goes auto, so entrances land
instantly rather than being skipped. It applies to `*`, so a component cannot opt
out of it by accident; the loading loops (a spinner, a skeleton) are named in its
exclusion and keep turning. A transition is left to the tokens, which swap to the 120 ms
fade, so a state change does not become a jump. Overlay entrances are the exception to the 0.01ms: they fade (opacity only) over `--dur-fast` through `--ef-motion-guard`, which only they set.
View Transitions (`document.startViewTransition`): the guard stops the groups and cross-fades the old and new snapshots over `--dur-fast`. A transition you name yourself (`view-transition-name: card`) keeps the keyframes you write for `::view-transition-old(card)` and `::view-transition-new(card)`, so inside your own `prefers-reduced-motion: reduce` block give them opacity-only keyframes. Call `document.startViewTransition?.(update) ?? update()`, so a browser without the API just runs `update`.
