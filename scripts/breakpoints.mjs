// The Meridian breakpoint scale (MD167): four named steps, the one source for every viewport width in component
// CSS, tokens/base.css, styles.css and landing.css. CSS cannot read a custom property inside a media query, so a
// width stays a number in the stylesheet and tests/breakpoints-named.test.mjs fails any width that is not a step
// (a step is `min-width: W`; the width just below it is `max-width: W - 1`). guidelines/breakpoints.md says what
// collapses at each step. DT34 moves these values into design-tokens; this file then reads them.
export const BREAKPOINTS = { xs: 480, sm: 640, md: 768, lg: 1024 };
