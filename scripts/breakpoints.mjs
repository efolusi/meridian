// The Meridian breakpoint scale (MD167): four named steps for new work. CSS cannot read a custom property inside
// a media query, so a width stays a number in the stylesheet and tests/breakpoints-named.test.mjs fails a width that
// is neither on the scale (`min-width: W`, or `max-width: W - 1`) nor an own edge listed there with its reason.
// guidelines/breakpoints.md says what sits on each step. DT34 moves these values into design-tokens; this file then reads them.
export const BREAKPOINTS = { xs: 480, sm: 640, md: 768, lg: 1024 };
