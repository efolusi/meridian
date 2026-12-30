import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BREAKPOINTS } from '../scripts/breakpoints.mjs';
import { readTokenCss } from './helpers/token-css.mjs';

// MD164: DESIGN.md is the one page of decisions. It must stay true of the code: every token it names exists, every
// measured ratio is a date-stamped number the tokens still give, every path it names exists, and the sections keep
// the order of the design-references checklist.
const design = readFileSync('DESIGN.md', 'utf8');
const lines = design.split('\n');

const SECTIONS = [
  'Overview',
  'Colors',
  'Typography',
  'Layout',
  'Elevation',
  'Shapes',
  'Components and states',
  "Do and Don't",
  'Responsive behavior',
  'Iteration guide',
  'Known gaps',
];

const declared = new Set();
for (const f of readdirSync('tokens').filter((n) => n.endsWith('.css'))) {
  for (const m of readFileSync(`tokens/${f}`, 'utf8').matchAll(/(--[a-z][\w-]*)\s*:/g)) declared.add(m[1]);
}

// The light and the dark role mapping of tokens/colors.css, as name to value (dark falls back to light).
const colors = readTokenCss('colors.css');
const decls = (block) =>
  Object.fromEntries([...block.matchAll(/(--[\w-]+):([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const lightBlock = colors.slice(colors.indexOf(':root,[data-theme="light"]{'), colors.indexOf('\n}\n'));
const darkStart = colors.indexOf('[data-theme="dark"]{');
const darkBlock = colors.slice(darkStart, colors.indexOf('\n}\n', darkStart));
const light = decls(lightBlock);
const dark = { ...light, ...decls(darkBlock) };

function resolve(map, value) {
  const m = /^var\((--[\w-]+)\)$/.exec(value);
  return m ? resolve(map, map[m[1]]) : value;
}
const channels = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const luminance = (hex) => {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe('DESIGN.md structure', () => {
  it('has the checklist sections, in order', () => {
    const found = lines.filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
    expect(found).toEqual(SECTIONS);
  });

  it('has no em dash and no buzzword in its prose (house copy rule)', () => {
    const prose = design.replace(/`[^`\n]*`/g, '');
    expect(prose.split('\n').filter((l) => l.includes('—'))).toEqual([]);
    expect(prose).not.toMatch(
      /\b(seamless|powerful|effortless|revolutionary|cutting[- ]edge|next[- ]generation|world[- ]class)\b/i,
    );
  });
});

describe('DESIGN.md tokens', () => {
  // A name ending in -* is a family (`--text-*`), not a token.
  const named = [
    ...new Set(
      [...design.matchAll(/(?<![\w-])(--[a-z][a-z0-9]*(?:-[a-z0-9]+)*)(-?\*)?/g)].filter((m) => !m[2]).map((m) => m[1]),
    ),
  ];

  it('names tokens', () => {
    expect(named.length).toBeGreaterThan(60);
  });

  it('names only custom properties the repo declares (tokens/*.css)', () => {
    expect(named.filter((n) => !declared.has(n))).toEqual([]);
  });

  it('names the design-tokens tag that is vendored', () => {
    const lock = JSON.parse(readFileSync('tokens/design-tokens.lock.json', 'utf8'));
    expect(design).toContain(`design-tokens ${lock.ref}`);
  });
});

describe('DESIGN.md measurements', () => {
  const rows = lines
    .map((l) =>
      /^\|\s*`(--(?:surface|text|border|accent|focus)(?:-[\w-]+)?)`\s*\|.*\|\s*(\d+\.\d\d)\s*\|\s*(\d+\.\d\d)\s*\|\s*$/.exec(
        l,
      ),
    )
    .filter(Boolean);

  it('has a measured row for each surface of the ladder, and for text, borders and the accent', () => {
    expect(rows.map((r) => r[1])).toEqual(
      expect.arrayContaining([
        '--surface-page',
        '--surface-subtle',
        '--surface-sunken',
        '--surface-card',
        '--surface-elevated',
        '--text-primary',
        '--text-secondary',
        '--text-muted',
        '--border-default',
        '--border-control',
        '--accent',
        '--accent-edge',
      ]),
    );
  });

  it.each(rows.map((r) => [r[1], r[2], r[3]]))(
    '%s ratios against the page match the tokens (light %s, dark %s)',
    (token, l, d) => {
      const against = (map) => ratio(resolve(map, map[token]), resolve(map, map['--surface-page'])).toFixed(2);
      expect([against(light), against(dark)]).toEqual([l, d]);
    },
  );

  it('puts a date on every block that states a measured ratio (two decimals, 4.53:1); a threshold such as 3:1 needs none', () => {
    const blocks = design.split(/\n\s*\n/);
    const undated = blocks.filter((b) => /\b\d+\.\d\d:1\b/.test(b) && !/\b20\d\d-\d\d-\d\d\b/.test(b));
    expect(undated).toEqual([]);
  });

  it('dates every ratio table (its rows hold bare numbers)', () => {
    const header = '| Token | Use | Light | Dark |';
    const tables = lines.map((l, i) => (l === header ? i : -1)).filter((i) => i >= 0);
    expect(tables.length).toBeGreaterThanOrEqual(4);
    for (const i of tables) {
      // The date sits in the text just above the table, back to the previous heading or table.
      let j = i - 1;
      const above = [];
      while (j >= 0 && !lines[j].startsWith('#') && !lines[j].startsWith('|')) above.unshift(lines[j--]);
      expect(above.join(' '), `table at line ${i + 1}`).toMatch(/\b20\d\d-\d\d-\d\d\b/);
    }
  });
});

// First declaration of every custom property in the files DESIGN.md quotes (the root block comes first in each).
const firstValue = {};
for (const f of ['typography.css', 'spacing.css', 'effects.css', 'base.css']) {
  const text = readFileSync(`tokens/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of text.matchAll(/(--[a-z][\w-]*)\s*:\s*([^;}\n]+)/g))
    if (!(m[1] in firstValue)) firstValue[m[1]] = m[2].trim();
}
const valueOf = (name) => {
  let v = firstValue[name];
  for (let i = 0; i < 5 && v !== undefined; i++) {
    const ref = /^var\((--[\w-]+)\)$/.exec(v);
    if (!ref) break;
    v = firstValue[ref[1]];
  }
  return v;
};
const NUMBER = '(-?\\d*\\.?\\d+)(px|ms|em)?';
const inline = new RegExp('`(--[a-z][\\w-]*)`\\s*\\(?\\s*' + NUMBER + '(?![\\w%]|\\.\\d)', 'g');
const rowStart = new RegExp('^\\|\\s*`(--[a-z][\\w-]*)`\\s*\\|\\s*' + NUMBER + '\\s*\\|');
// A claim is a token name in code, then a number and a unit: "`--radius-md` 16px", "`--space-1` (4px)", or a table row
// whose second cell is the value.
const claims = lines.flatMap((line, i) => {
  const out = [...line.matchAll(inline)].map((m) => ({ line: i + 1, name: m[1], num: m[2], unit: m[3] ?? '' }));
  const row = rowStart.exec(line);
  if (row) out.push({ line: i + 1, name: row[1], num: row[2], unit: row[3] ?? '' });
  return out;
});

describe('DESIGN.md token values', () => {
  it('claims a value for the tokens it repeats (the reader of this file relies on them)', () => {
    expect(claims.length).toBeGreaterThanOrEqual(50);
    const names = claims.map((c) => c.name);
    expect(names).toEqual(
      expect.arrayContaining([
        '--radius-md',
        '--space-4',
        '--control-h-md',
        '--dur-fast',
        '--text-lg',
        '--tap-min',
        '--sidebar-width',
        '--weight-bold',
        '--leading-tight',
        '--tracking-display',
        '--container-max',
        '--motion-press',
        '--opacity-disabled',
      ]),
    );
  });

  it('writes each claimed value as the tokens have it', () => {
    const wrong = claims
      .map((c) => {
        const v = valueOf(c.name);
        const m = v === undefined ? null : /^(-?\d*\.?\d+)(px|ms|em)?$/.exec(v);
        if (!m) return `line ${c.line}: ${c.name} is ${v === undefined ? 'not declared' : `not a plain number (${v})`}`;
        const same = Number(m[1]) === Number(c.num) && (m[2] ?? '') === c.unit;
        return same ? null : `line ${c.line}: ${c.name} is ${v} in the tokens, DESIGN.md says ${c.num}${c.unit}`;
      })
      .filter(Boolean);
    expect(wrong).toEqual([]);
  });
});

describe('DESIGN.md claims about the repo', () => {
  it('names only paths that exist', () => {
    const spans = [...design.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
    const paths = spans.filter(
      (s) =>
        /^(components|scripts|tests|guidelines|tokens|site|assets|skills|\.github)\//.test(s) ||
        /^[A-Z][A-Za-z]*\.md$|^tokens\.json$/.test(s),
    );
    const missing = paths.filter((p) => !/[<*{]/.test(p) && !existsSync(p));
    expect(missing).toEqual([]);
  });

  it('counts the components that ship', () => {
    const files = readdirSync('components', { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .flatMap((e) =>
        readdirSync(`components/${e.name}`)
          .filter((f) => f.endsWith('.jsx'))
          .map((f) => `${e.name}/${f}`),
      );
    const components = files.filter((f) => !f.startsWith('runtime/')).length;
    expect(design).toContain(`${components} components`);
  });

  it('writes the breakpoint steps of scripts/breakpoints.mjs', () => {
    for (const [step, width] of Object.entries(BREAKPOINTS))
      expect(design).toMatch(new RegExp(`\\|\\s*${step}\\s*\\|\\s*${width}px\\s*\\|`));
  });

  it('names every open row it points to under Known gaps', () => {
    const at = design.indexOf('## Known gaps');
    const gaps = design.slice(at);
    const ids = [...design.slice(0, at).matchAll(/\((MD\d+|#\d+), open/g)].map((m) => m[1]);
    expect(ids).toContain('#439');
    expect(ids.filter((id) => !new RegExp(`${id}\\b`).test(gaps))).toEqual([]);
  });
});

describe('DESIGN.md is pointed to', () => {
  it.each(['README.md', 'llms.txt', 'skills/SKILL.md'])('%s links DESIGN.md', (file) => {
    expect(readFileSync(file, 'utf8')).toMatch(/\bDESIGN\.md\b/);
  });
});
