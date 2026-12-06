import { describe, expect, it } from 'vitest';
import {
  allowlist,
  baseOf,
  findGaps,
  gapsOf,
  outsideHoverMedia,
  problems,
  splitSelectors,
} from '../scripts/state_coverage.mjs';

// MD297 (MD-M1, 2026-12-06 motion and feel audit): a pressable element draws its states. Presses answered nothing: 70 of 86
// interactive components had no pressed state. scripts/state_coverage.mjs reads every component's CSS; this test fails a
// pressable element (a rule with cursor:pointer) that has no :active rule, no :hover rule, a component that writes :hover
// outside @media (hover:hover), a component with no focus or disabled rule, and a submit control with no loading prop.
// A gap on purpose is on scripts/state_coverage_allowlist.json with its reason; the list only shrinks.
const css = (body) => `const CSS = \`\n${body}\n\`;`;

describe('every pressable element draws its states', () => {
  it('finds the pressables', () => {
    const all = findGaps();
    // the scan ran over the components: the allowlisted gaps alone are more than a handful
    expect(all.hover.length + all.pressed.length).toBeGreaterThan(10);
  });

  it('has no gap that is not on the allowlist, and no entry without a gap', () => {
    expect(problems()).toEqual([]);
  });

  it('every allowlist entry gives a reason', () => {
    for (const [kind, entries] of Object.entries(allowlist())) {
      for (const [key, reason] of Object.entries(entries))
        expect(reason.trim().split(/\s+/).length, `${kind} ${key}`).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('the scanner itself', () => {
  const full =
    css(`.x{cursor:pointer}
@media (hover:hover){.x:hover{background:red}}
.x:active:not(:is(:disabled,[aria-disabled="true"])){background:blue}
.x:focus-visible{outline:none}
.x:disabled{opacity:.5}`) + '\nexport const X = ({ disabled }) => <button disabled={disabled} className="x" />;';

  it('reports nothing for an element with every state', () => {
    expect(gapsOf('a/X.jsx', full)).toEqual({
      pressed: [],
      hover: [],
      plainHover: [],
      focusVisible: [],
      disabled: [],
      loading: [],
    });
  });

  it('fails an element with no pressed rule', () => {
    const text = full.replace(/\.x:active[^\n]*\n/, '');
    expect(gapsOf('a/X.jsx', text).pressed).toEqual(['a/X.jsx .x']);
  });

  it('fails an element with no hover rule', () => {
    const text = full.replace(/@media \(hover:hover\)\{[^\n]*\n/, '');
    expect(gapsOf('a/X.jsx', text).hover).toEqual(['a/X.jsx .x']);
  });

  it('fails a :hover outside @media (hover:hover)', () => {
    const text = full.replace('@media (hover:hover){.x:hover{background:red}}', '.x:hover{background:red}');
    expect(gapsOf('a/X.jsx', text).plainHover).toEqual(['a/X.jsx']);
  });

  it('does not ask a component that cannot be disabled for a disabled rule', () => {
    const text = full
      .replace(/\.x:disabled[^\n]*\n/, '')
      .replace(/\nexport const X[^\n]*$/, '\nexport const X = () => <a className="x" />;');
    expect(gapsOf('a/X.jsx', text).disabled).toEqual([]);
  });

  it('fails a component with no focus rule or no disabled rule', () => {
    expect(gapsOf('a/X.jsx', full.replace(/\.x:focus-visible[^\n]*\n/, '')).focusVisible).toEqual(['a/X.jsx']);
    expect(gapsOf('a/X.jsx', full.replace(/\.x:disabled[^\n]*\n/, '')).disabled).toEqual(['a/X.jsx']);
  });

  it('fails a submit control with no loading prop, and passes one that takes it', () => {
    const submit = `${full}\nexport const X = () => <button type="submit" className="x" />`;
    expect(gapsOf('a/X.jsx', submit).loading).toEqual(['a/X.jsx']);
    expect(gapsOf('a/X.jsx', `${submit}\n// takes loading`).loading).toEqual([]);
  });

  it('matches the pressed rule of the same element only', () => {
    const text = full.replace('.x:active:not', '.y:active:not');
    expect(gapsOf('a/X.jsx', text).pressed).toEqual(['a/X.jsx .x']);
  });

  it('reads the element out of its states and splits a list on the commas outside brackets', () => {
    expect(baseOf('.a:hover:not(:is(:disabled,[aria-disabled="true"]))')).toBe('.a');
    expect(baseOf('.a[data-state="open"]:active')).toBe('.a');
    expect(splitSelectors('.a,.b:is(c,d),.e')).toEqual(['.a', '.b:is(c,d)', '.e']);
    expect(outsideHoverMedia('.a{}@media (hover:hover){.a:hover{x:y}}.b{}')).toBe('.a{}.b{}');
  });
});
