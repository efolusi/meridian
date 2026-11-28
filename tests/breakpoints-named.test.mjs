import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { BREAKPOINTS } from '../scripts/breakpoints.mjs';

// MD167: the code had nine viewport widths (559, 640, 641, 719, 720, 767, 860, 880, 1021) plus 480, 520 and
// 599, with no scale and no page that says which is which. Every viewport width in the library is now a step of
// BREAKPOINTS: `min-width: W`, or `max-width: W - 1` for the width just below it. Widths of an element
// (max-width: 720px on a message) are not viewport widths and are not read here. blocks/, starters/, showcases/
// and site/ are pages built from the library, not the library; they keep their own widths until a row moves them onto the scale.
// The root HTML templates (404.html, hello.html, index.html, thumbnail.html) are read too: consumers copy them.

const SCOPE = /^(?:components\/.+\.jsx|tokens\/(?:base|layers)\.css|styles\.css|landing\.css|(?:404|hello|index|thumbnail)\.html)$/;
const files = execFileSync('git', ['ls-files'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n').filter((f) => SCOPE.test(f));
const steps = Object.values(BREAKPOINTS);
const allowed = new Set([...steps, ...steps.map((w) => w - 1)]);

// A width that is the fit of one layout, not a step of the system, keeps its own edge, with the reason. A layout that
// fits at 880px must not stack because of a rename (MD167 moved the 404 language grid to 1024 and the browser check
// scripts/check_not_found.mjs failed at 880). The list only shrinks: an entry that is not used any more fails.
// The grid is two columns of text at most 34ch wide (18px type) with a 2rem gap inside 56rem: at 880px each column is 400px.
export const OWN_EDGE = {
  'tokens/base.css': { 880: 'the 404 language grid: two sections side by side from 880px, where each column is 400px for text at most 34ch wide (scripts/check_not_found.mjs asserts 879 stacked, 880 side by side)' },
};

/** Every pixel width tested by a media query or matchMedia call in the text, with its line. */
export function viewportWidths(text) {
  const out = [];
  const preludes = [...text.matchAll(/@media([^{]*)\{/g)].map((m) => ({ index: m.index, prelude: m[1] }));
  // A media condition in JS: matchMedia('(max-width: 767px)') or a constant such as const PHONE = '(max-width:767px)'.
  for (const m of text.matchAll(/(['"`])((?:\(\s*(?:min|max)-width\s*:\s*[\d.]+(?:px|em|rem)\s*\)\s*(?:and\s*)?)+)\1/g)) preludes.push({ index: m.index, prelude: m[2] });
  for (const { index, prelude } of preludes) {
    for (const w of prelude.matchAll(/\(\s*(min|max)-width\s*:\s*([\d.]+)(px|em|rem)\s*\)/g)) {
      const px = w[3] === 'px' ? Number(w[2]) : Number(w[2]) * 16;
      out.push({ line: text.slice(0, index).split('\n').length, width: px, written: `${w[1]}-width: ${w[2]}${w[3]}` });
    }
  }
  return out;
}

describe('viewportWidths', () => {
  it('reads min and max widths of a media query and of matchMedia, not element widths', () => {
    expect(viewportWidths('@media (max-width:559px){.a{max-width:720px}}').map((w) => w.width)).toEqual([559]);
    expect(viewportWidths("const q = window.matchMedia('(max-width: 767px)')").map((w) => w.width)).toEqual([767]);
    expect(viewportWidths("const PHONE = '(max-width:767px)';").map((w) => w.width)).toEqual([767]);
    expect(viewportWidths('@media (min-width:40rem) and (max-width:64rem){}').map((w) => w.width)).toEqual([640, 1024]);
    expect(viewportWidths('.a{min-width:260px}@media (hover:hover){}')).toEqual([]);
  });
});

describe('breakpoint scale (MD167)', () => {
  it('has four named steps, in ascending order', () => {
    expect(Object.keys(BREAKPOINTS)).toEqual(['xs', 'sm', 'md', 'lg']);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
  });

  it('every viewport width in the library is a step, or the width just below one', () => {
    const bad = files.flatMap((file) => viewportWidths(readFileSync(file, 'utf8')).filter((w) => !allowed.has(w.width) && !OWN_EDGE[file]?.[w.width]).map((w) => `${file}:${w.line} ${w.written}`));
    expect(bad).toEqual([]);
  });

  it('a max-width is the width just below a step, a min-width is the step', () => {
    const bad = files.flatMap((file) => viewportWidths(readFileSync(file, 'utf8')).filter((w) => !OWN_EDGE[file]?.[w.width] && (w.written.startsWith('max') ? !steps.includes(w.width + 1) : !steps.includes(w.width))).map((w) => `${file}:${w.line} ${w.written}`));
    expect(bad).toEqual([]);
  });

  it('an own edge is used, has a reason, and is not a step', () => {
    for (const [file, widths] of Object.entries(OWN_EDGE)) {
      const used = viewportWidths(readFileSync(file, 'utf8')).map((w) => w.width);
      for (const [width, reason] of Object.entries(widths)) {
        expect(used, `${file} ${width}`).toContain(Number(width));
        expect(reason.length, `${file} ${width}: a reason`).toBeGreaterThan(30);
        expect(allowed.has(Number(width)), `${file} ${width} is a step: drop the entry`).toBe(false);
      }
    }
  });

  it('the guideline names every step and its width', () => {
    const doc = readFileSync('guidelines/breakpoints.md', 'utf8');
    for (const [name, width] of Object.entries(BREAKPOINTS)) expect(doc, name).toMatch(new RegExp(`\\|\\s*${name}\\s*\\|\\s*${width}px`));
  });
});
