# Breakpoints

The one page of the viewport widths. Four named steps are the scale for new work; the edges the library already had keep their width, listed below with the reason. The source is `scripts/breakpoints.mjs`, and `tests/breakpoints-named.test.mjs` fails a viewport width that is neither on the scale nor an own edge with a reason. CSS cannot read a custom property inside a media query, so a width stays a number in the stylesheet: a step is `min-width: W`, and the width just below it is `max-width: W - 1` (for example `min-width: 768px` and `max-width: 767px`).

The values move into design-tokens as breakpoint tokens (DT34); this page and the script then read them.

## The steps

| Step | Width | Reads as | What sits on the step |
|---|---|---|---|
| xs | 480px | A narrow phone | `Dialog` footer: buttons sit in a row from 480px, in a column below it |
| sm | 640px | A large phone, a small tablet | Nothing yet; new work that switches layout here uses it |
| md | 768px | A tablet in portrait | `Sidebar` becomes a sheet and `SideNav` is never collapsed below 768px; text controls are 16px below 768px so iOS Safari does not zoom (MD86) |
| lg | 1024px | A small laptop | Nothing yet; new work that switches layout here uses it |

## Own edges

A layout that already fits at a width between two steps keeps that width. Moving it onto the scale changes the look between the two widths, and that is a look decision, not a rename. The reasons are in `OWN_EDGE` of `tests/breakpoints-named.test.mjs`; the list only shrinks, and a test pins its length.

| Component or file | Edge | What happens |
|---|---|---|
| `Alert` | `max-width:559px` | The action drops under the text |
| `Toast` | `max-width:599px` | The toast stack spans the screen |
| `AlertDialog` | `max-width:520px` | The buttons stack |
| `Hero` | `max-width:640px` | The actions stack, one width for the pair (MD147) |
| `SiteFooter` | `max-width:640px` | The footer columns stack |
| `SiteHeader` | `max-width:859px`; in `site-header-folds/`: `max-width:868px` (Toolips), `max-width:872px` (Cuwan), `max-width:899px` (Komando), `max-width:911px` (Kongkow), `max-width:1080px` (Trady) | The links and the header tools give way to the menu button at each live site's own switch width (read 2026-12-28); a site links only its own fold file |
| `TabBar` | `max-width:719px` and `min-width:720px` | The tab bar shows below 720px; from 720px the `TopNav` carries the links |
| `landing.css` | `min-width:641px` and `min-width:1021px` | The landing tablet and desktop spacing |
| Shared 404 page (`not-found.css`) | `min-width:880px` | Two languages side by side (each column is 400px; `scripts/check_not_found.mjs` asserts 879px stacked, 880px side by side) |

## Container and text width

`--container-max` (1200px) is the widest page content and `--container-text` (720px) the widest running text (`tokens/spacing.css`).

## Not decided yet

- Whether the own edges move onto the scale. Each move changes the look between the two widths, so it is decided with pictures of the component at the in-between widths, light and dark.
- A column and gutter rule for pages. The library has no grid component; pages place their own.
- How type scales on a phone. Today only text controls change (16px below `md`); headings keep their size.
- How images behave across steps.
- `blocks/`, `starters/`, `showcases/` and `site/` are pages built from the library and keep their own widths (600, 700, 760, 900, 1080, 1220 and rem widths).

## Adding a width

Use a step. If a component needs another switch point, ask whether it is the size of the component rather than of the screen: use a container query or `min()`/`clamp()` on its own width, which this scale does not govern. A new step changes `scripts/breakpoints.mjs`, this page and the changelog together.
