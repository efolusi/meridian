# Motion

The one page of the motion rule. The numbers are the tokens of `tokens/effects.css` (design-tokens v0.9.0, [docs/motion.md](https://github.com/efolusi/design-tokens/blob/main/docs/motion.md)); `tests/md120-motion-guideline.test.mjs` reads this page against that file, so a changed token fails until the page says so. A component takes a duration and a curve from the tokens and never writes its own: `scripts/check_motion.mjs` fails a literal.

## When to animate

Often the answer is no. Motion confirms an action; it never plays for its own sake.

| Moment | Rule |
|---|---|
| A keystroke, a row hover, the content behind a tab | At once, or a colour or opacity transition of `--dur-fast` or less. |
| A menu people open many times a day | No opening animation; an exit at most. |
| A view's first load, a success, an empty state | The few moments that deserve a short entrance. |
| Anything that changes state | Leaves a static cue too: a colour, an icon or a label. Motion is never the only feedback. |
| An action revealed by hover (message actions, row buttons, a sort arrow) | Hidden at rest only where a pointer can hover: inside `@media (hover: hover)` it is revealed by `:hover` and `:focus-within`. Where nothing hovers, `@media (hover: none), (pointer: coarse)`, it is shown at rest: an action a touch user cannot reach is a defect. |
| Interactive state | A transition, so it can reverse mid-flight. Keyframes only for a sequence that runs once. |
| What may animate | `opacity` and `transform`; a measured height. Name the properties: never `transition: all`. |

## Duration

Small things are fast, large things take longer.

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 120 ms | A hover or focus colour, a symbol swap, a tooltip. Also the reduced-motion fade. |
| `--dur-base` | 200 ms | Something arriving or leaving in place: a menu, a notice, a card state. |
| `--dur-slow` | 250 ms | A panel opening in place, and the exit of a modal. |
| `--dur-modal` | 400 ms | A modal, a drawer or a panel arriving: `Dialog`, `AlertDialog`, `Drawer`, `Sheet`. The one long duration. |
| `--dur-progress` | 250 ms | A bar moving to a new value, with `linear`. |
| `--dur-loop`, `--dur-loop-slow` | 1400 ms, 1600 ms | One turn of a loop, with `linear`: a skeleton pulse over `--dur-loop`, a skeleton shimmer over `--dur-loop-slow`. The pulse and the dots of `Loader` and a pending `ToolCall` read `--dur-loop`; the ring of a pulsing `StatusDot` and the status line of `GeneratedImage` read `--dur-loop-slow`. A loop with another period keeps it as a literal in `scripts/motion_allowlist.json`, with its reason. |
| `--dur-spin` | 800 ms | One turn of a rotating spinner, with `linear`: `Spinner`, the `Button` spinner, the glyph spinners of `AgentRun`, `Sandbox`, `Todo` and `ToolCall`. Defined in `tokens/base.css` until design-tokens carries it. |

Product UI never runs longer than 250 ms, except a modal, a drawer or a panel arriving.

## Easing

| Token | Use |
|---|---|
| `--ease-enter` | Every enter, exit and state change: ease-out, fast start, no overshoot. |
| `--ease-exit` | The same curve as `--ease-enter`: an exit takes ease-out too. |
| `--ease-standard` | A change in place. |
| `--ease-emphasised` | The Switch thumb only, the one control that has weight and travels. It overshoots 4 percent, so nothing else uses it. |

There is no bounce. A loop takes `linear`. A colour or opacity change never takes a spring. A test fails any component other than the `Switch` thumb that names `--ease-emphasised`.

## Enter scale and travel

The larger the surface, the smaller the scale it enters from, because a big surface scaling from 0.95 changes too much of the screen.

| Token | Value | Use |
|---|---|---|
| `--motion-enter-scale-sm` | 0.97 | `Tooltip`, `DropdownMenu`, `ContextMenu`, `Toast`. |
| `--motion-enter-scale-lg` | 0.98 | `Dialog`, `AlertDialog`, the `NavigationMenu` panel. |

A popup scales from the side that faces its trigger, never from the centre, where the component knows that side: `Tooltip` at its arrow, `DropdownMenu` by `data-side`. A dialog centred on the screen keeps the centre.

| Token | Value | Use |
|---|---|---|
| `--shift-sm` | 4 px | A text swap, a hover lift. |
| `--shift-md` | 8 px | How far a page or a small element arrives. |
| `--shift-lg` | 16 px | A card or a reveal-on-scroll lift. |
| `--shift-xl` | 32 px | A long travel: a page, a section, a sheet or side panel entering. |

Travel only as far as shows where the thing came from.

A menu or popover on glass moves and fades in, from the side that faces its trigger: `DropdownMenu` and `Popover` move over `--dur-base`, each travelling `--shift-sm` (4 px) away from the trigger, and `DropdownMenu` also scaling from `--motion-enter-scale-sm`. `HoverCard` keeps its own move, 2 px up from below over `--dur-base`. The opacity is its own animation over `--dur-fast` on `--ease-enter`: the panel is opaque after 120 ms, so text does not read through it for the whole move. A sheet or drawer never fades (it is large, and text would read through it). `ContextMenu` keeps its short scale-in without opacity.

## Exits

An exit is one step shorter than its enter, on `--ease-exit`:

| Enter | Exit |
|---|---|
| `--dur-fast` (120 ms) | `--dur-fast`: nothing is shorter. |
| `--dur-base` (200 ms) | `--dur-fast` (120 ms) |
| `--dur-slow` (250 ms) | `--dur-base` (200 ms) |
| `--dur-modal` (400 ms) | `--dur-slow` (250 ms) |

The phone menu of `SiteHeader` is the exception: its panel and scrim fade in over `--dur-slow` and close at once, because a link chosen in it is already on its way. Its menu icon cross-fades to the X over `--dur-fast`, both ways. The panel opens rarely on a page, so it may fade; `aria-expanded` and the focus change at once and never wait for the fade.

Slide fully out only where the destination carries meaning, as a drawer closing does.

Every overlay that animates in animates out: `Popover`, `HoverCard`, `Tooltip`, `DropdownMenu`, `ContextMenu`, `Select`, `Combobox`, `TimePicker`, `ModelSelector`, `Citation`, `NavigationMenu`, the jump button of `Conversation`, `Toast` (a custom one too), `Dialog`, `AlertDialog`, `Drawer`, `Sheet`. The overlay stays mounted, with `data-state="closed"`, until its `ef-*-out` animation has ended, then unmounts; where no exit runs it goes at once. A product writes no exit and no unmount delay of its own.

| Kind | Exit |
|---|---|
| A panel on a solid surface (`Select`, `Combobox`, `TimePicker`, `ModelSelector`, `Citation`, `NavigationMenu`, `Tooltip`, `Toast`, `Dialog`, `AlertDialog`) and the jump button | Opacity to 0 and back to the value the enter started from (scale, shift). The scrim of a dialog lets go over `--dur-fast`, so the panel inside stays visible for its own exit. |
| A menu or popover on thick glass (`Popover`, `HoverCard`, `DropdownMenu`) | Opacity to 0 and the enter's transform backwards, over `--dur-fast`. `ContextMenu` scales in place, no opacity. |
| A sheet or drawer on glass | Slides fully out the way it came, no opacity: a sheet stays opaque while it moves (design-tokens docs/glass.md). |
| Under reduced motion | A solid panel, a menu and a popover fade in and out over `--dur-fast`. A sheet, a drawer or the context menu goes at once. |

## Press

A control that scales down while pressed (press 0.98, fast 120: the house values) reads `--motion-press` (0.98) over `transform var(--dur-fast) var(--ease-enter)`: `Button`, `IconButton`, the `Input` file button, `Checkbox`, `Radio`, the composer send button. The two buttons of a product page (`Button size="page"` and `"page-sm"`) press to `--motion-press-page` (0.96), the press of the approved pages. `tests/md123-press.test.mjs` fails any other scale-down on `:active`. A disabled control never presses. `--motion-lift` (1.012) is the hover lift of a card, not a press. A hover fill is written inside `@media (hover: hover)`, so a touch screen never keeps it.

Every pressable component answers a press, not only the ones that scale. The pressed state is the hover look one step deeper, written next to the component's other states: a fill (`--state-pressed`) on a row, an item, a tab or a chip; the link colour step (`--text-link-hover`) on a link; the accent step (`--accent-active`) on an accent fill; a `filter: brightness(.92)` where the selected state is a solid fill whose text a grey fill would hide (a selected calendar day, an active toolbar button). It is a state of `:active` on a control that is not disabled, it shows on touch (it is not inside `(hover:hover)`), and it takes the colour change over `--dur-fast` on `--ease-enter`. `tests/md-state-coverage.test.mjs` fails a control with `cursor: pointer` that has no pressed rule, with an allowlist (`scripts/state_coverage_allowlist.json`) that only shrinks.

## Loading

A `Button` that declares `loading` (true or false) follows the wait contract of design-tokens `docs/motion.md`, the same on web and native: it is busy at once (clicks ignored, `aria-busy`, no `disabled` look: it keeps full strength), the spinner shows only after `--hold-spinner-delay` (300 ms), so a request that answers sooner never flashes one, and once shown it stays at least `--hold-spinner-min` (500 ms). A second click within `--guard-click` (300 ms) of the first is ignored. The spinner fades in over `--dur-fast` and turns over `--dur-spin`; under reduced motion it keeps turning (a frozen spinner reads as a hung page). A button with no `loading` prop is unchanged. `tests/md-m3-loading-button.test.jsx` runs the contract with fake timers.

## Page transition

A page change inside one origin cross-fades the old page into the new one. `tokens/base.css` turns it on (`@view-transition { navigation: auto }`) for every page that loads the library, and sets the root fade to `--dur-base` on `--ease-enter`, opacity only, in place of the browser's 250 ms `ease`. A page opts out with `data-page-transition="off"` on `<html>`: the groups and snapshots do not animate and the swap is instant. A single-page app calls `document.startViewTransition` itself and gets the same timing from the same rule. One number for every page, the docs site and the starters included: `--dur-base`. A page carries only its opt-in line, `@view-transition { navigation: auto }` (it has to be in the page itself), and writes no `::view-transition` rule of its own. A page writes no reduce rule: under reduce `tokens/base.css` runs the fade over `--dur-fast` and stops the groups, and `animation: none` there turns the fade into a hard cut. Move the page header and the side navigation out of the fade with `view-transition-name` (as the docs site does) when they must hold still. The transition does not hide a slow server: a page that answers after a second still shows the old page for that second, so cut the wait first.

## Reduced motion

Under `prefers-reduced-motion: reduce` the tokens swap themselves, so a component needs no query of its own: `--dur-base`, `--dur-slow` and `--dur-modal` become the `--dur-fast` fade, `--shift-*` is 0, the enter scales are 1, `--dur-progress` is 0 and `--ease-emphasised` becomes `--ease-standard`. Movement, blur and scale are gone; opacity stays: an enter or an exit is a short cross-fade. The press stays, because it is brief feedback and not travel. `--ef-motion-guard` is the animation duration under reduce (0.01 ms for every element, so a looping animation stops); an overlay entrance or exit sets it to `--dur-fast` with `animation-name: ef-reduce-fade` (`ef-reduce-fade-out` for the closed state). A JavaScript animation checks `matchMedia('(prefers-reduced-motion: reduce)')` itself.

| Under reduce | What happens | Where |
|---|---|---|
| A loop that signals loading (`Spinner`, the `Button` spinner, `Skeleton`, `Loader`, an indeterminate `Progress`, a stream pulse) | Keeps running at its own duration and curve. A frozen spinner reads as a hung page. | Left out of the guard by name in `tokens/base.css`. |
| A sweep (`Skeleton` shimmer, `Loader` shimmer, the `Attachment` title while it uploads or processes) or a pulse of the `Table` loading rows | Keeps moving, in place: no sweep, a slow opacity pulse over `--dur-loop-slow` (1.6 s) that dips to .6 for the shapes and to the pulse floor for text (the `Attachment` title is plain `--text-primary` again). Nothing goes still. The bars stay faint by design (1.21:1 to 1.12:1 on a light card, 1.28:1 to 1.15:1 on a dark card): the pulse and the table's `aria-busy` carry the cue. In Windows High Contrast the `Loader` shimmer is plain text and the `Table` bars are `GrayText`. | Its own `prefers-reduced-motion` rule in the component; the guard leaves the selector out by name. |
| Any other loop (a caret, a marquee, a growing ring, a scaling bar) | Stops: one iteration, no delay. | The guard. |
| A transition that moves (a chevron turning, a tick or a dot scaling in) | Does not run; the new state shows at once. Opacity stays and fades over `--dur-fast`. | One rule in `tokens/base.css`. |
| The phone menu of `SiteHeader` and its menu icon | Neither fades: the menu and the X show at once. | Written for `no-preference` only in the component. |
| The press scale | Stays. | Not touched. |

A product does not write its own reduce rule for any of this, and does not set `--ef-motion-guard` on a loop.

## Theme switch

A theme swap changes every colour at once, so every transition is off for it. `swapTheme(fn)` (called by `ThemeToggle` and `browser/marketing.js`) sets `data-theme-switching` on `<html>`, runs the swap, and removes the attribute after two animation frames; the rule in `tokens/base.css` is `[data-theme-switching] * { transition: none !important }`. See the Swap row of the Theme contract in [theming.md](theming.md#theme-contract). A product deletes any local copy.
