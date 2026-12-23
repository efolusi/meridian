// The CSS of each component as a file of its own, for the npm build (scripts/build_npm.mjs).
//
// A page that imports base.css and the CSS of the components it uses ships those rules and no others; styles.css,
// which carries components.css, stays the one-line choice for a page that wants everything. `<group>/<Name>.css`
// sits beside `<group>/<Name>.js`: it imports the CSS files of the components that module draws (its relative
// imports), then holds its own rules in the `meridian` cascade layer, the layer components.css and runtime injection
// use. A bundler reads each file once, however many files import it.
//
// The order of rules between two components follows the page's imports, as it follows render order on the CDN
// path, where each component injects its CSS when it first renders. scripts/check_light_pages.mjs holds every site
// demo to the same pixels on these files as on styles.css, whose components.css is in path order.

import fs from 'node:fs';
import path from 'node:path';

const CSS_LITERAL = /const CSS = `([\s\S]*?)`;/;
const RELATIVE_JSX = /from\s+['"](\.\.?\/[^'"]+)\.jsx['"]/g;

/** Every component module: `{ id: 'forms/Button', group, name, src }`, in path order. */
export function componentModules(root) {
  const out = [];
  for (const group of fs.readdirSync(path.join(root, 'components')).sort()) {
    const dir = path.join(root, 'components', group);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      if (!f.endsWith('.jsx')) continue;
      const name = f.slice(0, -4);
      out.push({ id: `${group}/${name}`, group, name, src: fs.readFileSync(path.join(dir, f), 'utf8') });
    }
  }
  return out;
}

/** The module's own CSS (the text of its `const CSS` literal, trailing space removed), or '' when it has none. */
export function ownCss(src) {
  const m = src.match(CSS_LITERAL);
  return m ? m[1].replace(/\s+$/, '') : '';
}

/** The component modules a module imports by relative path, as ids, sorted. */
export function moduleDeps(mod) {
  const deps = new Set();
  for (const [, spec] of mod.src.matchAll(RELATIVE_JSX)) {
    deps.add(path.posix.join(mod.group, spec));
  }
  deps.delete(mod.id);
  return [...deps].sort();
}

/** Whether a module exports a public component (a capitalised name), the modules that get a CSS file. */
function hasComponent(src) {
  return /^export (?:function|const|class) [A-Z]/m.test(src);
}

/**
 * The CSS files of the npm build: Map of dist path (`forms/Button.css`) to its text. A module whose own CSS and
 * imported CSS are all empty gets a file with one comment, so a page can follow one rule: import the CSS file of
 * every component it imports.
 */
export function componentCssFiles(root) {
  // The layer order statement of tokens/layers.css opens every file that carries a rule. A component stylesheet that
  // loads before base.css (a layout that imports a component before its global stylesheet) would otherwise make
  // `meridian` the first layer, below Tailwind's `tw-preflight`, and preflight would undo the component's look.
  const order = fs.readFileSync(path.join(root, 'tokens', 'layers.css'), 'utf8').match(/@layer [^;{]+;/);
  if (!order) throw new Error('tokens/layers.css has no @layer order statement');
  const mods = componentModules(root);
  const byId = new Map(mods.map((m) => [m.id, m]));
  const carries = new Map(); // id -> whether the module's CSS, with what it imports, has any rule
  const visit = (id, seen) => {
    if (carries.has(id)) return carries.get(id);
    if (seen.has(id)) return false; // a cycle adds nothing a module on it does not already carry
    seen.add(id);
    const mod = byId.get(id);
    const result = Boolean(mod) && (ownCss(mod.src) !== '' || moduleDeps(mod).some((d) => visit(d, seen)));
    seen.delete(id);
    carries.set(id, result);
    return result;
  };
  const files = new Map();
  for (const mod of mods) {
    if (!hasComponent(mod.src)) continue;
    const lines = [];
    for (const dep of moduleDeps(mod)) {
      if (!byId.has(dep) || !visit(dep, new Set())) continue;
      const rel = path.posix.relative(mod.group, dep);
      lines.push(`@import "${rel.startsWith('.') ? rel : `./${rel}`}.css";`);
    }
    const own = ownCss(mod.src);
    if (own) lines.push(`@layer meridian{${own}\n}`);
    files.set(
      `${mod.id}.css`,
      lines.length ? `${[order[0], ...lines].join('\n')}\n` : `/* ${mod.name} has no CSS of its own. */\n`,
    );
  }
  return files;
}

/** The text of `files` with every @import replaced by the file it names, each file once: what a bundler emits. */
export function resolveCss(dir, files) {
  const seen = new Set();
  const read = (file) => {
    const abs = path.resolve(file);
    if (seen.has(abs)) return '';
    seen.add(abs);
    return fs
      .readFileSync(abs, 'utf8')
      .replace(/@import\s+['"]([^'"]+)['"];\n?/g, (_, spec) => read(path.join(path.dirname(abs), spec)));
  };
  return files.map((f) => read(path.join(dir, f))).join('');
}
