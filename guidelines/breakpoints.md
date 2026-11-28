# Breakpoints

The one page of the viewport widths. Four named steps; every viewport width in the library is one of them. The source is `scripts/breakpoints.mjs`, and `tests/breakpoints-named.test.mjs` fails a width that is not a step. CSS cannot read a custom property inside a media query, so a width stays a number in the stylesheet: a step is `min-width: W`, and the width just below it is `max-width: W - 1` (for example `min-width: 768px` and `max-width: 767px`). Never write a width between steps.

The values move into design-tokens as breakpoint tokens (DT34); this page and the script then read them.

## The steps

| Step | Width | Reads as | What collapses here |
|---|---|---|---|
| xs | 480px | A narrow phone | `Dialog` and `AlertDialog` footers: buttons sit in a row from 480px, and stack in one column below it (`AlertDialog` buttons also go full width) |
| sm | 640px | A large phone, a small tablet | `Hero` actions, `SiteFooter` columns and the `Alert` action stack below 640px; the toast stack spans the screen below 640px; `landing.css` takes its tablet spacing from 640px |
| md | 768px | A tablet in portrait | `Sidebar` becomes a sheet and `SideNav` is never collapsed below 768px; `TabBar` shows below 768px and hides from it; text controls are 16px below 768px so iOS Safari does not zoom (MD86) |
| lg | 1024px | A small laptop | `SiteHeader` shows its links and actions from 1024px and a menu button below; `landing.css` takes its desktop spacing from 1024px |

## A width that keeps its own edge

A layout that fits at a width between two steps keeps that width, with its reason in `OWN_EDGE` of `tests/breakpoints-named.test.mjs`. Today one: the shared 404 page sets its two languages side by side from 880px (each column is 400px for text of at most 34ch; `scripts/check_not_found.mjs` asserts 879px stacked and 880px side by side). The list only shrinks.

## Container and text width

`--container-max` (1200px) is the widest page content and `--container-text` (720px) the widest running text (`tokens/spacing.css`).

## Not decided yet

- A column and gutter rule for pages. The library has no grid component; pages place their own.
- How type scales on a phone. Today only text controls change (16px below `md`); headings keep their size.
- How images behave across steps.
- `blocks/`, `starters/`, `showcases/` and `site/` are pages built from the library and keep their own widths (600, 700, 760, 900, 1080, 1220 and rem widths) until they move onto the scale.

## Adding a width

Use a step. If a component needs another switch point, ask whether it is the size of the component rather than of the screen: use a container query or `min()`/`clamp()` on its own width, which this scale does not govern. A new step changes `scripts/breakpoints.mjs`, this page and the changelog together.
