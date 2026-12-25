// A page ships only the CSS and icons it uses: the parts of the npm build that make it so.
// scripts/check_entry_size.mjs gates the bytes of a one-component page and of a Button with three icons;
// scripts/check_light_pages.mjs compares the pixels of a page on base.css plus its components with styles.css.
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { componentCssFiles, componentModules, ownCss } from '../scripts/component_css.mjs';
import {
  SOURCE as GLYPH_SOURCE,
  glyphExport,
  glyphFiles,
  glyphSource,
  iconNames,
  namesInIconPositions,
  readSvgs,
  splitGlyphImports,
  usedGlyphs,
} from '../scripts/icon_glyphs.mjs';
import * as npmIcon from '../scripts/npm/Icon.js';
import { Icon as CopyInIcon } from '../registry/icons/Icon.jsx';
import { SVGS } from '../registry/icons/_svg.js';
import { Button } from '../components/forms/Button.jsx';
import { Icon as CdnIcon } from '../components/icons/Icon.jsx';

const ROOT = path.resolve(import.meta.dirname, '..');
const files = componentCssFiles(ROOT);
const mods = componentModules(ROOT);

afterEach(cleanup);

describe('the CSS file of each component', () => {
  it('holds a one-component page to that component: SkipLink.css has only the SkipLink rules', () => {
    const css = files.get('navigation/SkipLink.css');
    expect(css).not.toMatch(/@import/);
    expect(css).toContain('.ef-skip{');
    expect(css).not.toContain('.ef-btn{');
  });

  it('imports the CSS of the components it draws, by relative path, before its own rules', () => {
    const css = files.get('feedback/Dialog.css');
    expect(css.split('\n').slice(1, 3)).toEqual([
      '@import "../forms/IconButton.css";',
      '@import "../overlay/Portal.css";',
    ]);
    expect(css).toMatch(/\n@layer meridian\{\n?\.ef-dialog/);
    expect(files.get('marketing/SiteHeader.css')).toContain('@import "./SiteHeaderTools.css";');
    expect(files.get('marketing/SiteHeaderTools.css')).toContain('@import "./ThemeToggle.css";');
    expect(files.get('marketing/SiteHeaderTools.css')).toContain('@import "../forms/Button.css";');
  });

  it('carries every component CSS literal exactly once across the files, inside the meridian layer', () => {
    const all = [...files.values()].join('\n');
    let literals = 0;
    for (const mod of mods) {
      const own = ownCss(mod.src);
      if (!own) continue;
      literals += 1;
      expect(all.split(`@layer meridian{${own}\n}`).length - 1, mod.id).toBe(1);
    }
    expect(literals).toBeGreaterThan(100);
  });

  it('gives every component module a file, and a component with no CSS a comment, never an empty file', () => {
    const withComponent = mods
      .filter((m) => /^export (?:function|const|class) [A-Z]/m.test(m.src))
      .map((m) => `${m.id}.css`);
    expect([...files.keys()].sort()).toEqual(withComponent.sort());
    expect(files.get('icons/Icon.css')).toBe('/* Icon has no CSS of its own. */\n');
    expect(files.has('runtime/runtime.css')).toBe(false);
  });

  it('opens with the layer order of tokens/layers.css, so meridian stays above a preflight layer whatever loads first', () => {
    const order = fs.readFileSync(path.join(ROOT, 'tokens', 'layers.css'), 'utf8').match(/@layer [^;{]+;/)[0];
    expect(order).toBe('@layer theme,base,tw-preflight,meridian,components,utilities;');
    for (const [file, css] of files) {
      if (css.startsWith('/*')) continue;
      expect(css.split('\n')[0], file).toBe(order);
    }
  });

  it('imports only files that carry a rule', () => {
    for (const [file, css] of files) {
      for (const [, spec] of css.matchAll(/@import "([^"]+)";/g)) {
        const target = path.posix.join(path.posix.dirname(file), spec);
        expect(files.get(target), `${file} -> ${spec}`).toBeDefined();
        expect(files.get(target).startsWith('/*'), `${file} imports the empty ${target}`).toBe(false);
      }
    }
  });
});

describe('one module per icon', () => {
  it('names each export after its icon, clear of reserved words', () => {
    expect(glyphExport('check')).toBe('checkGlyph');
    expect(glyphExport('arrow-right')).toBe('arrowRightGlyph');
    expect(glyphExport('trash-2')).toBe('trash2Glyph');
    expect(glyphExport('package')).toBe('packageGlyph');
    const names = iconNames(ROOT);
    const exports = names.map(glyphExport);
    expect(new Set(exports).size).toBe(names.length);
    for (const id of exports) expect(id).toMatch(/^[a-z][A-Za-z0-9]*Glyph$/);
  });

  it('writes a client module and its type for every icon, with the markup the name draws', () => {
    const out = glyphFiles(SVGS);
    expect(out.size).toBe(Object.keys(SVGS).length * 2);
    const js = out.get('icons/check.js');
    expect(js.startsWith("'use client';\n")).toBe(true);
    expect(js).toContain(`svg: ${JSON.stringify(SVGS.check)}`);
    expect(js).toContain("[Symbol.for('@efolusi/meridian:glyph')]: true");
    expect(out.get('icons/check.d.ts')).toContain('export declare const checkGlyph: IconGlyph;');
  });

  it("keeps the sources' glyph module to the glyphs the components import, with the markup of the name map", () => {
    const used = usedGlyphs(ROOT);
    expect(fs.readFileSync(path.join(ROOT, GLYPH_SOURCE), 'utf8')).toBe(glyphSource(readSvgs(ROOT), used));
    expect(used).toEqual(expect.arrayContaining(['chevron-down', 'loader-circle', 'x']));
    expect(used.length).toBeLessThan(iconNames(ROOT).length);
    expect(readSvgs(ROOT)).toEqual(SVGS);
  });

  it('keeps the IconName type equal to assets/icons/, so an unknown name is a type error', () => {
    const types = fs.readFileSync(path.join(ROOT, 'components', 'icons', 'Icon.d.ts'), 'utf8');
    const union = types.slice(
      types.indexOf('export type IconName ='),
      types.indexOf(';', types.indexOf('export type IconName =')),
    );
    expect([...union.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1])).toEqual(iconNames(ROOT));
    expect(types).toContain('export type IconSource = IconName | IconGlyph;');
  });

  it("turns a component's import of the glyph module into one import per icon module, and refuses a name that is no glyph", () => {
    const src = "import React from 'react';\nimport { chevronDownGlyph, xGlyph } from '../runtime/glyphs.jsx';\n";
    expect(splitGlyphImports(src, iconNames(ROOT))).toBe(
      "import React from 'react';\nimport { chevronDownGlyph } from '../icons/chevron-down.js';\nimport { xGlyph } from '../icons/x.js';\n",
    );
    expect(() => splitGlyphImports("import { nopeGlyph } from '../runtime/glyphs.jsx';", iconNames(ROOT))).toThrow(
      'nopeGlyph is not a glyph',
    );
  });

  it('finds every component passing glyphs, never a name, where an icon goes', () => {
    const names = iconNames(ROOT);
    for (const mod of mods) expect(namesInIconPositions(mod.src, names), mod.id).toEqual([]);
    // the check sees a name in each position it covers
    expect(
      namesInIconPositions(
        'const a = <Icon name={on ? "check" : "x"} />; const b = { icon: "bell" }; const c = <Button iconLeft="copy" />;',
        names,
      ).map(([n]) => n),
    ).toEqual(['check', 'x', 'bell', 'copy']);
  });

  it('finds no component that builds an icon name at run time', () => {
    for (const mod of mods) {
      const code = mod.src.replace(/const CSS = `[\s\S]*?`;/, '');
      expect(code, mod.id).not.toMatch(/\b(?:name|icon\w*)=\{\s*`/);
      expect(code, mod.id).not.toMatch(/\b(?:name|icon\w*)=\{\s*['"][a-z0-9-]*['"]\s*\+/);
    }
  });
});

describe('the npm Icon', () => {
  const { Icon, iconNamesContext } = npmIcon;
  const glyph = (name) => Object.freeze({ name, svg: SVGS[name], [Symbol.for('@efolusi/meridian:glyph')]: true });
  // React logs a caught render error; the assertion is on the throw.
  const quiet = () => vi.spyOn(console, 'error').mockImplementation(() => {});

  it('draws a glyph with the markup of the copy-in Icon by name', () => {
    const a = render(<Icon name={glyph('check')} size={20} title="Done" />).container.innerHTML;
    cleanup();
    const b = render(<CopyInIcon name="check" size={20} title="Done" />).container.innerHTML;
    expect(a).toBe(b);
    expect(a).toContain('<svg');
  });

  it('has no list of names that other modules fill: a name draws under IconNames or not at all', () => {
    expect(Object.keys(npmIcon).sort()).toEqual(['Icon', 'iconNamesContext']);
    const under = render(
      <iconNamesContext.Provider value={SVGS}>
        <Icon name="wallet" />
      </iconNamesContext.Provider>,
    ).container;
    expect(under.querySelector('svg')).not.toBeNull();
  });

  it('throws in development on a name with no IconNames above it, naming the glyph to import', () => {
    const error = quiet();
    expect(() => render(<Icon name="chevron-down" />)).toThrow(
      "import { chevronDownGlyph } from '@efolusi/meridian/icons/chevron-down.js'",
    );
    error.mockRestore();
  });

  it('throws in development on an object that is not a glyph, so no JSON value reaches the page as HTML', () => {
    const error = quiet();
    expect(() => render(<Icon name={{ name: 'check', svg: '<img src=x onerror=alert(1)>' }} />)).toThrow(
      'not a Meridian glyph',
    );
    error.mockRestore();
  });

  it('in a production browser draws nothing and warns once instead', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const a = render(<Icon name="mail" />).container;
      expect(a.querySelector('[data-slot="icon"]').innerHTML).toBe('');
      render(<Icon name="mail" />);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('@efolusi/meridian/icons/mail.js');
    } finally {
      warn.mockRestore();
      vi.unstubAllEnvs();
    }
  });

  it('does not read a name that is a property of every object', () => {
    const error = quiet();
    expect(() =>
      render(
        <iconNamesContext.Provider value={SVGS}>
          <Icon name="constructor" />
        </iconNamesContext.Provider>,
      ),
    ).toThrow('has no glyph');
    error.mockRestore();
  });
});

describe('the copy-in Icon', () => {
  it('takes a glyph as well as a name', () => {
    const g = Object.freeze({ name: 'x', svg: SVGS.x, [Symbol.for('@efolusi/meridian:glyph')]: true });
    const a = render(<CopyInIcon name={g} />).container.innerHTML;
    cleanup();
    expect(a).toBe(render(<CopyInIcon name="x" />).container.innerHTML);
  });
});

describe('a glyph where a component takes a name', () => {
  const glyph = (name) => Object.freeze({ name, svg: SVGS[name], [Symbol.for('@efolusi/meridian:glyph')]: true });

  it('turns the arrow-up-right bubble of a Button by its glyph as by its name', () => {
    const byGlyph = render(
      <Button size="lg" variant="primary" iconBubble={glyph('arrow-up-right')}>
        Go
      </Button>,
    ).container;
    expect(byGlyph.querySelector('.ef-btn__bubble').hasAttribute('data-turn')).toBe(true);
    cleanup();
    const other = render(
      <Button size="lg" variant="primary" iconBubble={glyph('arrow-right')}>
        Go
      </Button>,
    ).container;
    expect(other.querySelector('.ef-btn__bubble').hasAttribute('data-turn')).toBe(false);
  });

  it('draws in the CDN Icon at once, with no request', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const a = render(<CdnIcon name={glyph('check')} size={20} />).container.innerHTML;
    expect(a).toContain('<svg');
    expect(fetchSpy).not.toHaveBeenCalled();
    cleanup();
    expect(render(<CopyInIcon name="check" size={20} />).container.innerHTML).toBe(a);
    fetchSpy.mockRestore();
  });
});

describe('the docs name every new entry', () => {
  it('the framework guide shows base.css, a component CSS file and a glyph import', () => {
    const guide = fs.readFileSync(path.join(ROOT, 'guidelines', 'frameworks.md'), 'utf8');
    expect(guide).toContain("import '@efolusi/meridian/base.css';");
    expect(guide).toContain("import '@efolusi/meridian/forms/Button.css';");
    expect(guide).toContain("import { checkGlyph } from '@efolusi/meridian/icons/check.js';");
    expect(guide).toContain('@efolusi/meridian/tokens.css');
    expect(guide).toContain('IconNames');
  });
});
