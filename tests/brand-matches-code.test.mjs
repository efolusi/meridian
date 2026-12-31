import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { componentFiles, componentRules } from './helpers/component-css.mjs';
import { readTokenCss } from './helpers/token-css.mjs';

// guidelines/brand.md, STYLEGUIDE.md and DESIGN.md repeat values that live in tokens/*.css and in the component CSS.
// They are read here against that source, so a changed token or component fails until the text follows.
// tests/design-md.test.mjs holds the plain token values of DESIGN.md; this file holds what its components draw.
const brand = readFileSync('guidelines/brand.md', 'utf8');
const style = readFileSync('STYLEGUIDE.md', 'utf8');
const design = readFileSync('DESIGN.md', 'utf8');
const skill = readFileSync('skills/SKILL.md', 'utf8');
const docs = [
  ['guidelines/brand.md', brand],
  ['STYLEGUIDE.md', style],
];
const bullet = (doc, name) => {
  const line = doc.split('\n').find((l) => l.startsWith(`- **${name}:**`));
  expect(line, `the bullet "${name}"`).toBeDefined();
  return line ?? '';
};

// A line of DESIGN.md by its first words: a table row ("| `--accent` |", "| Accent |") or a paragraph ("Blur:").
const designLine = (start) => {
  const line = design.split('\n').find((l) => l.startsWith(start));
  expect(line, `the DESIGN.md line "${start}"`).toBeDefined();
  return line ?? '';
};

const decls = (css, open) => {
  const start = css.indexOf(open);
  return Object.fromEntries(
    [...css.slice(start, css.indexOf('\n}\n', start)).matchAll(/(--[\w-]+):([^;\n]+)/g)].map((m) => [
      m[1],
      m[2].trim(),
    ]),
  );
};
const sheets = ['colors.css', 'typography.css', 'spacing.css', 'effects.css'].map(readTokenCss);
const light = Object.assign({}, ...sheets.map((css) => decls(css, ':root,[data-theme="light"]{')));
const dark = Object.assign(
  { ...light },
  ...sheets.filter((css) => css.includes('\n[data-theme="dark"]{')).map((css) => decls(css, '\n[data-theme="dark"]{')),
);
Object.assign(light, decls(readTokenCss('base.css'), ':root{')); // the two label gaps
const resolve = (map, value) => {
  const name = /^(?:var\()?(--[\w-]+)\)?$/.exec(value)?.[1];
  return name ? resolve(map, map[name] ?? `undeclared ${name}`) : value;
};

const files = Object.fromEntries(
  componentFiles().map((f) => [
    f.split('/').pop().replace('.jsx', ''),
    readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''),
  ]),
);
const rules = componentRules().map((r) => ({ ...r, name: r.file.split('/').pop().replace('.jsx', '') }));
const body = (name, selector) => {
  const found = rules
    .filter((r) => r.name === name && r.selector === selector)
    .map((r) => r.body)
    .join(';');
  expect(found, `${name}: ${selector}`).not.toBe('');
  return found;
};
const prop = (css, name) => new RegExp(`(?:^|;)${name}:([^;]+)`).exec(css)?.[1];
const tokenOf = (value) => /--[\w-]+/.exec(value)?.[0];
const componentsWith = (re) =>
  Object.keys(files)
    .filter((n) => re.test(files[n]))
    .sort();
const namesIn = (text) => [...new Set([...text.matchAll(/`([A-Z][A-Za-z]+)`/g)].map((m) => m[1]))].sort();

describe.each(docs)('%s states the token values', (_, doc) => {
  it('as `--token` (value)', () => {
    for (const [, token, value] of doc.matchAll(/`(--[\w-]+)` \((-?[\d.]+(?:px|em|ms)?)\)/g))
      expect(resolve(light, token), token).toBe(value);
  });
  it('as value ... (`--token`)', () => {
    for (const [, value, token] of doc.matchAll(/(\d+(?:px|ms))(?:(?!\d(?:px|ms))[^()])*\(`(--[\w-]+)`\)/g))
      expect(resolve(light, token), token).toBe(value);
  });
  it('as `--token` (`x` in light, `y` in dark)', () => {
    for (const [, token, l, d] of doc.matchAll(/`(--[\w-]+)` \(`([^`]+)` in light, `([^`]+)` in dark\)/g)) {
      expect([resolve(light, token), resolve(dark, token)], token).toEqual([resolve(light, l), resolve(dark, d)]);
    }
  });
});

describe('colour', () => {
  const themed = (token) => new RegExp(`\`${token}\` \\(\`[^\`]+\` in light, \`[^\`]+\` in dark\\)`);
  it('names the page and the card border by role, with both themes', () => {
    const text = bullet(brand, 'Surfaces');
    expect(text).toMatch(themed('--surface-page'));
    expect(body('Card', '.ef-card')).toContain('border:1px solid var(--border-default)');
    expect(text).toMatch(themed('--border-default'));
    expect(text.replace(/\([^)]*\)/g, ''), 'a ramp stop is not a role').not.toMatch(/--(sand|brand|cocoa|copper)-\d/);
  });
  it('gives primary actions the fill of the primary Button', () => {
    const fill = tokenOf(prop(body('Button', '.ef-btn--primary'), 'background'));
    for (const doc of [brand, skill]) {
      const said = doc.split(/(?<=[.;,])\s/).filter((s) => /primary actions/i.test(s));
      expect(said.length).toBeGreaterThan(0);
      for (const s of said) expect(s).toContain(`\`${fill}\``);
    }
    expect(designLine('| Accent |')).toContain(`| \`${fill}\``);
    expect(designLine('| Accent |')).toContain('primary action');
    expect(designLine('| Accent |')).not.toMatch(/--brand-\d/);
  });
  it('gives brand bands and the quiet hover the fill the code paints', () => {
    const band = tokenOf(prop(body('Section', '.ef-section[data-tone="band"]'), 'background'));
    expect(bullet(brand, 'Color')).toMatch(themed(band));
    expect(bullet(brand, 'Hover')).toContain(
      `\`${tokenOf(prop(body('Button', '.ef-btn--ghost:hover'), 'background'))}\` wash for quiet ones`,
    );
    expect(bullet(brand, 'Hover')).toContain(
      `\`Card\` (\`${tokenOf(prop(body('Card', '.ef-card--interactive:hover'), 'border-color'))}\``,
    );
  });
  it('gives the roles of DESIGN.md the values of both themes', () => {
    const rows = [...design.matchAll(/^\| `(--[\w-]+)` \|[^|]*\(`([^`]+)` in light, `([^`]+)` in dark\)/gm)];
    expect(rows.map((m) => m[1])).toEqual(['--surface-page', '--surface-brand', '--border-default']);
    for (const [, token, l, d] of rows)
      expect([resolve(light, token), resolve(dark, token)], token).toEqual([resolve(light, l), resolve(dark, d)]);
    expect(designLine('| `--border-hover` |')).toContain(
      `\`Card\` reads the ramp stop \`${tokenOf(prop(body('Card', '.ef-card--interactive:hover'), 'border-color'))}\``,
    );
  });
  it('names the colours of selected text', () => {
    const css = (name) => readTokenCss(name).match(/::selection\{\s*background:var\((--[\w-]+)\)/)[1];
    expect(bullet(brand, 'Color')).toContain(`(\`${css('base.css')}\` and \`${css('colors.css')}\`)`);
  });
  it('says info is reserved while no component reads it', () => {
    expect(light).toHaveProperty('--status-info-bg');
    expect(componentsWith(/--(?:status-)?info-/)).toEqual([]);
    expect(bullet(brand, 'Color')).toMatch(/info, that no component reads/);
    expect(design).toContain('info is reserved: no component reads it');
  });
});

describe('type', () => {
  it('states display and wordmark tracking', () => {
    expect(bullet(brand, 'Display tracking')).toContain(`\`--tracking-display\` (${light['--tracking-display']})`);
    expect(bullet(brand, 'Type')).not.toMatch(/tracking/);
    expect(designLine('Weights:')).toContain(`\`--tracking-display\` ${light['--tracking-display']}`);
    for (const [name, sel] of [
      ['SiteHeader', '.ef-site-header__brand'],
      ['SideNav', '.ef-sidenav__name'],
    ]) {
      expect(prop(body(name, sel), 'letter-spacing'), name).toContain('var(--tracking-display)');
      expect(bullet(brand, 'Wordmark'), name).toContain('`--tracking-display`');
      expect(designLine('Weights:').split('wordmark in')[1], name).toMatch(
        new RegExp(`\`${name}\`.* read \`--tracking-display\``),
      );
    }
  });
  it('states every weight the display face is set in, and who takes the odd ones', () => {
    const used = {};
    for (const r of rules.filter(
      (x) => /font-family:var\(--font-display/.test(x.body) && /font-weight:/.test(x.body),
    )) {
      const value = prop(r.body, 'font-weight');
      const weight = /\d{3}/.exec(resolve(light, value))?.[0];
      (used[weight] ??= new Set()).add(r.name);
    }
    const text = bullet(brand, 'Display weight');
    const exceptions = /Display type is 600 or 700.*?Leading:/.exec(designLine('Weights:'))?.[0] ?? '';
    expect(exceptions).toContain('680');
    const knob = readFileSync('guidelines/theming.md', 'utf8').match(/`--weight-display` \((\d+)\)/)[1];
    expect(knob).toBe(light['--weight-display']);
    expect([...new Set(text.match(/\b\d{3}\b/g))].sort()).toEqual(Object.keys(used).sort());
    for (const [w, names] of Object.entries(used))
      if (w !== '600' && w !== '700')
        for (const n of names) for (const t of [text, exceptions]) expect(t, w).toContain(`\`${n}\``);
    expect(bullet(brand, 'Type')).not.toMatch(/weight \d/);
  });
  it('states the smallest text and names every component that goes below it', () => {
    const text = bullet(brand, 'Smallest text');
    const smallest = parseInt(light['--text-2xs'], 10);
    expect(text).toContain(`${smallest}px (\`--text-2xs\`)`);
    expect(brand).not.toMatch(/minimum \d+px/);
    const small = rules
      .flatMap((r) => [...r.body.matchAll(/font-size:([^;]+)/g)].map((m) => [r.name, parseFloat(resolve(light, m[1]))]))
      .filter(([, px]) => px > 0 && px < smallest); // 0 hides a label
    expect(namesIn(text)).toEqual([...new Set(small.map(([n]) => n))].sort());
    const sizes = small.map(([, px]) => px);
    const range = `from ${Math.min(...sizes)}px to ${Math.max(...sizes)}px`;
    expect(text).toContain(range);
    expect(designLine('Sizes are')).toContain(`The smallest text is \`--text-2xs\` (${smallest}px)`);
    expect(designLine('Sizes are')).toContain(range);
  });
});

describe('radius', () => {
  // The panel of each overlay, and the radius its CSS reads.
  const overlays = {
    Dialog: '.ef-dialog__content',
    AlertDialog: '.ef-alertdialog__content',
    Drawer: '.ef-drawer[data-vaul-drawer-direction=bottom]',
    Popover: '.ef-popover__panel',
    DropdownMenu: '.ef-dropdown-menu__content',
    ContextMenu: '.ef-context-menu__content',
    HoverCard: '.ef-hovercard__panel',
    Toast: '.ef-toast',
  };
  const parts = () =>
    Object.fromEntries(
      [...bullet(brand, 'Radii').matchAll(/\d+px((?:(?!\d+px)[^()])*)\(`(--radius-\w+)`\)/g)].map((m) => [m[2], m[1]]),
    );
  it.each(Object.entries(overlays))('%s is listed under the radius it reads', (name, sel) => {
    const token = tokenOf(prop(body(name, sel), 'border-radius'));
    expect(parts()[token], token).toContain(`\`${name}\``);
    expect(designLine(`| \`${token}\` |`), token).toContain(`\`${name}\``);
  });
  it('states the default shape and the pill shape of controls and fields', () => {
    const pill = decls(readTokenCss('base.css'), '[data-shape="pill"]{');
    const button = /var\(--press-radius,var\((--[\w-]+)\)\)/.exec(body('Button', '.ef-btn'))[1];
    const field = /var\(--field-radius,var\((--[\w-]+)\)\)/.exec(body('Input', '.ef-input__el'))[1];
    expect(field).toBe(button);
    for (const text of [
      bullet(brand, 'Shape'),
      style.split('\n').find((l) => l.startsWith('- Radius follows')) ?? '',
    ]) {
      expect(text).toContain(`\`${button}\``);
      expect(text).toContain('data-shape="pill"');
      expect(text).toMatch(new RegExp(`--press-radius\`(?:: | to )\`${tokenOf(pill['--press-radius'])}\``));
      expect(text).toMatch(new RegExp(`--field-radius\`(?:: | to )\`${tokenOf(pill['--field-radius'])}\``));
    }
  });
});

describe('effects are named lists', () => {
  it.each([
    ['Blur', /backdrop-filter:|ef-glass--blur/],
    ['Gradients', /(?:linear|radial|conic)-gradient\(/],
    ['Inset shadows', /inset (?!0 0 0 )-?\d/],
  ])('%s names exactly the components that have one', (name, re) => {
    expect(namesIn(bullet(brand, name))).toEqual(componentsWith(re));
    expect(namesIn(designLine(`${name}:`))).toEqual(componentsWith(re));
  });
  it('Transparency names the glass that does not blur', () => {
    const blur = componentsWith(/backdrop-filter:|ef-glass--blur/);
    const clear = componentsWith(/ef-glass|--material-tint/).filter((n) => !blur.includes(n));
    // TopNav is in both lists: it blurs only when it is sticky.
    expect(namesIn(bullet(brand, 'Transparency'))).toEqual([...clear, 'TopNav'].sort());
  });
  it('quality-review.md names the same blurred components', () => {
    const row = readFileSync('guidelines/quality-review.md', 'utf8')
      .split('\n')
      .find((l) => l.startsWith('| Blur |'));
    expect(namesIn(row)).toEqual(componentsWith(/backdrop-filter:|ef-glass--blur/));
  });
});

describe('the state matrix of STYLEGUIDE.md', () => {
  const STATES = {
    Hover: /:hover/,
    Focus: /:focus/,
    Active: /:active/,
    Disabled: /disabled/,
    Loading: /data-loading/,
    Error: /aria-invalid/,
    Empty: /::placeholder|\[data-placeholder\]/,
  };
  // The file of each row and the parts of the component the row speaks of.
  const ROWS = {
    'Button, primary': ['Button', /^\.ef-btn(--primary)?(?![\w.-])/],
    'Button, secondary': ['Button', /^\.ef-btn(--secondary)?(?![\w.-])/],
    Input: ['Input', /^\.ef-input__el(?![\w.-])/],
    Select: ['Select', /^\.ef-select-(trigger|value)(?![\w.-])/],
    Checkbox: ['Checkbox', /^\.ef-check(--disabled|__box)?(?![\w.-])/],
    Radio: ['Radio', /^\.ef-radio(--disabled|__dot|__input)?(?![\w.-])/],
    Switch: ['Switch', /^\.ef-switch(--disabled)?(?![\w.-])/],
    Tabs: ['Tabs', /^\.ef-tabs__tab(?![\w.-])/],
    'Menu item': ['DropdownMenu', /^\.ef-dropdown-menu__item(?![\w.-])/],
    Card: ['Card', /^\.ef-card(--interactive)?(?![\w.-])(?!\[data-size)/],
    Alert: ['Alert', /^\.ef-alert(?![\w.-])/],
    Badge: ['Badge', /^\.ef-badge(--default)?(?![\w.-])/],
  };
  const splitTop = (s) => s.split(/,(?![^(]*\))/);
  const withoutNot = (s) => {
    let out = s;
    for (let i = out.indexOf(':not('); i >= 0; i = out.indexOf(':not(')) {
      let depth = 1;
      let j = i + 5;
      for (; depth > 0 && j < out.length; j += 1) depth += out[j] === '(' ? 1 : out[j] === ')' ? -1 : 0;
      out = out.slice(0, i) + out.slice(j);
    }
    return out;
  };
  const section = style.slice(
    style.indexOf('## State matrix'),
    style.indexOf('\n## ', style.indexOf('## State matrix') + 1),
  );
  const [head, , ...lines] = section
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .map((l) =>
      l
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim()),
    );

  it('has a row for each core component and a column for each state', () => {
    expect(head).toEqual(['Component', 'Rest', ...Object.keys(STATES)]);
    expect(lines.map((l) => l[0])).toEqual(Object.keys(ROWS));
  });
  it.each(Object.keys(ROWS))('%s: a filled cell is in the CSS, an empty one has no rule', (row) => {
    const [name, base] = ROWS[row];
    const own = rules
      .filter((r) => r.name === name)
      .flatMap((r) => splitTop(withoutNot(r.selector)).map((s) => ({ selector: s.trim(), body: r.body })))
      .filter((r) => base.test(r.selector));
    const cells = lines.find((l) => l[0] === row) ?? [];
    head.slice(1).forEach((state, i) => {
      const cell = cells[i + 1];
      const css = own
        .filter((r) => (state === 'Rest' ? /^[.\w-]+$/.test(r.selector) : STATES[state].test(r.selector)))
        .map((r) => r.body)
        .join(';');
      expect(cell !== '', `${state}: the cell is "${cell}", the CSS is "${css}"`).toBe(css !== '');
      for (const [, code] of cell.matchAll(/`([^`]+)`/g))
        expect(css, `${state} ${code}`).toMatch(
          code.startsWith('--')
            ? new RegExp(`var\\(${code}[,)]`)
            : new RegExp(`(?:^|;)${code.replace('.', '\\.')}(?:;|$)`),
        );
    });
  });
});

describe('the accessibility target', () => {
  it('is the one the axe run checks, in every document that names it', () => {
    const tag = [...readFileSync('scripts/a11y.mjs', 'utf8').matchAll(/'wcag(\d)(\d)aa'/g)].pop();
    const target = `WCAG ${tag[1]}.${tag[2]} AA`;
    expect(readFileSync('guidelines/accessibility.md', 'utf8')).toContain(`The target is ${target}.`);
    expect(readFileSync('README.md', 'utf8')).toContain(`${target} is the target`);
    expect(designLine('**Accessibility target:**')).toContain(target);
  });
});

describe('the same facts where other documents repeat them', () => {
  const file = (path) => readFileSync(path, 'utf8');
  it('README.md gives the ends of the radius scale', () => {
    const steps = ['xs', 'sm', 'md', 'lg', 'xl'].map((step) => parseFloat(light[`--radius-${step}`]));
    expect(file('README.md')).toContain(`a ${Math.min(...steps)}px-to-${Math.max(...steps)}px radius scale`);
  });
  it('README.md promises no spring: motion.md says there is no bounce', () => {
    expect(file('guidelines/motion.md')).toContain('There is no bounce.');
    expect(file('README.md')).not.toMatch(/spring/i);
  });
  it('the IconButton prompt names the fill the solid variant paints', () => {
    expect(file('components/forms/IconButton.jsx')).toContain('.ef-iconbtn--solid{background:var(--accent);');
    expect(file('components/forms/IconButton.prompt.md')).toContain('`solid` (the accent fill)');
  });
  it('no document calls the primary button ink or says the system has no gradient', () => {
    expect(brand).toMatch(/\*\*Gradients:\*\* never as a surface or a fill\. The exceptions are/);
    expect(file('guidelines/governance.md')).not.toMatch(/ink button/);
    for (const path of ['guidelines/governance.md', 'showcases/website/README.md'])
      expect(file(path), path).toMatch(/gradient as a surface or a fill/);
  });
});
