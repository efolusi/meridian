// The Meridian breakpoint scale (MD167): four named steps for new work. CSS cannot read a custom property inside
// a media query, so a width stays a number in the stylesheet and tests/breakpoints-named.test.mjs fails a width that
// is neither on the scale (`min-width: W`, or `max-width: W - 1`) nor an own edge listed there with its reason.
// guidelines/breakpoints.md says what sits on each step. The widths are written once, as `--breakpoint-*` in
// tokens/spacing.css (vendored from design-tokens, DT34); this file reads them from there and holds no number.
import { readFileSync } from 'node:fs';

const spacingCss = readFileSync(new URL('../tokens/spacing.css', import.meta.url), 'utf8');

function readBreakpoints(css) {
  const scale = {};
  for (const [, step, width] of css.matchAll(/--breakpoint-([a-z]+):\s*(\d+)px\s*;/g)) scale[step] = Number(width);
  for (const step of ['xs', 'sm', 'md', 'lg']) {
    if (!(step in scale)) throw new Error(`tokens/spacing.css has no --breakpoint-${step}`);
  }
  return scale;
}

export const BREAKPOINTS = readBreakpoints(spacingCss);
