import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { BREAKPOINTS } from '../scripts/breakpoints.mjs';

// MD167: the library tested twelve viewport widths with no scale and no page that says which is which. The four
// steps of BREAKPOINTS (xs 480, sm 640, md 768, lg 1024) are the scale for new work: `min-width: W`, or
// `max-width: W - 1` for the width just below it. A layout that already fits at another width keeps its edge, listed
// in OWN_EDGE with the reason: moving it onto the scale changes the look between the two widths, and that is a look
// decision with pictures, not a rename. 2.7.1 moves no edge. Widths of an element (max-width: 720px on a message) are not
// viewport widths and are not read here. blocks/, starters/, showcases/ and site/ are pages built from the library;
// they keep their own widths. The root HTML templates (404.html, hello.html, index.html, thumbnail.html) are read
// too: consumers copy them.

const SCOPE =
  /^(?:components\/.+\.jsx|tokens\/(?:base|layers)\.css|styles\.css|landing\.css|not-found\.css|site-header-folds\/\d+\.css|(?:404|hello|index|thumbnail)\.html)$/;
const files = execFileSync('git', ['ls-files'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\n')
  .filter((f) => SCOPE.test(f));
const steps = Object.values(BREAKPOINTS);
const onScale = (w) => (w.written.startsWith('max') ? steps.includes(w.width + 1) : steps.includes(w.width));

// The list only shrinks: an entry that is not used any more, or that is on the scale, fails.
export const OWN_EDGE = [
  {
    file: 'components/feedback/Alert.jsx',
    written: 'max-width: 559px',
    reason: 'the action drops under the text below 560px (a layout choice since 2.x, measured at 375, 768 and 1440)',
  },
  {
    file: 'components/feedback/AlertDialog.jsx',
    written: 'max-width: 520px',
    reason: 'the buttons stack at 520px and below, where the 512px panel fills the screen',
  },
  {
    file: 'components/feedback/Toast.jsx',
    written: 'max-width: 599px',
    reason: 'the toast stack spans the screen below 600px and keeps its corner above it',
  },
  {
    file: 'components/marketing/Hero.jsx',
    written: 'max-width: 640px',
    reason:
      'the hero actions stack at 640px and below, with one width for the pair (MD147, scripts/check_hero_pair.mjs)',
  },
  {
    file: 'components/marketing/SiteFooter.jsx',
    written: 'max-width: 640px',
    reason: 'the footer columns stack at 640px and below, the same edge as the Hero actions',
  },
  {
    file: 'components/marketing/SiteHeader.jsx',
    written: 'max-width: 859px',
    reason:
      'the default fold: the menu button shows at 859px and below, the switch width of the live Cops, Zoyya and Serv headers (read 2026-12-28)',
  },
  {
    file: 'site-header-folds/868.css',
    written: 'max-width: 868px',
    reason: 'the fold of the live Toolips header (read 2026-12-28); only that site links this file',
  },
  {
    file: 'site-header-folds/872.css',
    written: 'max-width: 872px',
    reason: 'the fold of the live Cuwan header (read 2026-12-28); only that site links this file',
  },
  {
    file: 'site-header-folds/899.css',
    written: 'max-width: 899px',
    reason: 'the fold of the live Komando header (read 2026-12-28); only that site links this file',
  },
  {
    file: 'site-header-folds/911.css',
    written: 'max-width: 911px',
    reason: 'the fold of the live Kongkow header (read 2026-12-28); only that site links this file',
  },
  {
    file: 'site-header-folds/1080.css',
    written: 'max-width: 1080px',
    reason: 'the fold of the live Trady header (read 2026-12-28); only that site links this file',
  },
  {
    file: 'components/navigation/TabBar.jsx',
    written: 'max-width: 719px',
    reason: 'the tab bar shows below 720px and keeps its scroll space only while it shows',
  },
  {
    file: 'components/navigation/TabBar.jsx',
    written: 'min-width: 720px',
    reason: 'from 720px the TopNav carries the same links, so the tab bar hides',
  },
  {
    file: 'landing.css',
    written: 'min-width: 641px',
    reason:
      'the landing tablet spacing, as shipped in 2.7.0; the edge between 640 and 641 is not measured against efolusi.com',
  },
  {
    file: 'landing.css',
    written: 'min-width: 1021px',
    reason: 'the landing desktop spacing, as shipped in 2.7.0; not measured against efolusi.com',
  },
  {
    file: 'not-found.css',
    written: 'min-width: 880px',
    reason:
      'the 404 language grid: two sections side by side from 880px, where each column is 400px for text at most 34ch wide (scripts/check_not_found.mjs asserts 879 stacked, 880 side by side)',
  },
];
// The list held 11 entries when the scale landed in 2.7.1. A new viewport width is a step of BREAKPOINTS, never a new entry; the
// one exception is SiteHeader's folds (2.21.0): each is the switch width read on a live product site, not a layout choice, and
// each fold but the default lives in its own file under site-header-folds/ (row MD400 may reduce them).
// Moving an own edge onto the scale removes its entry: lower this number in the same change.
const OWN_EDGE_COUNT = 16;
const isOwn = (file, w) => OWN_EDGE.some((e) => e.file === file && e.written === w.written);

/** Every pixel width tested by a media query or matchMedia call in the text, with its line. */
export function viewportWidths(text) {
  const out = [];
  const preludes = [...text.matchAll(/@media([^{]*)\{/g)].map((m) => ({ index: m.index, prelude: m[1] }));
  // A media condition in JS: matchMedia('(max-width: 767px)') or a constant such as const PHONE = '(max-width:767px)'.
  for (const m of text.matchAll(/(['"`])((?:\(\s*(?:min|max)-width\s*:\s*[\d.]+(?:px|em|rem)\s*\)\s*(?:and\s*)?)+)\1/g))
    preludes.push({ index: m.index, prelude: m[2] });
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

  it('the steps are the --breakpoint-* tokens of tokens/spacing.css, the one place the widths are written', () => {
    const written = {};
    for (const line of readFileSync('tokens/spacing.css', 'utf8').split('\n')) {
      const [name, value] = line.trim().replace(/;$/, '').split(/:\s*/);
      if (name?.startsWith('--breakpoint-')) written[name.slice('--breakpoint-'.length)] = value;
    }
    expect(Object.keys(written), 'the token file defines exactly these four steps').toEqual(['xs', 'sm', 'md', 'lg']);
    expect(Object.fromEntries(Object.entries(BREAKPOINTS).map(([step, width]) => [step, `${width}px`]))).toEqual(
      written,
    );
  });

  it('every viewport width in the library is on the scale or an own edge with a reason', () => {
    const bad = files.flatMap((file) =>
      viewportWidths(readFileSync(file, 'utf8'))
        .filter((w) => !onScale(w) && !isOwn(file, w))
        .map((w) => `${file}:${w.line} ${w.written}`),
    );
    expect(bad).toEqual([]);
  });

  it('an own edge is used, has a reason, and is not on the scale', () => {
    for (const e of OWN_EDGE) {
      const found = viewportWidths(readFileSync(e.file, 'utf8')).filter((w) => w.written === e.written);
      expect(found.length, `${e.file} ${e.written} is used`).toBeGreaterThan(0);
      expect(
        found.every((w) => !onScale(w)),
        `${e.file} ${e.written} is on the scale: drop the entry`,
      ).toBe(true);
      expect(e.reason.length, `${e.file} ${e.written}: a reason`).toBeGreaterThan(30);
    }
  });

  it('the own-edge list only shrinks', () => {
    expect(
      OWN_EDGE.length,
      `OWN_EDGE has ${OWN_EDGE.length} entries, the pin says ${OWN_EDGE_COUNT}: never add an entry (use a step); after removing one, lower OWN_EDGE_COUNT`,
    ).toBe(OWN_EDGE_COUNT);
  });

  it('the guideline names every step and every own edge', () => {
    const doc = readFileSync('guidelines/breakpoints.md', 'utf8');
    for (const [name, width] of Object.entries(BREAKPOINTS))
      expect(doc, name).toMatch(new RegExp(`\\|\\s*${name}\\s*\\|\\s*${width}px`));
    for (const e of OWN_EDGE) expect(doc, `${e.file} ${e.written}`).toContain(e.written.replace('-width: ', '-width:'));
  });
});
