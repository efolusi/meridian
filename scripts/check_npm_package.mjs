// Import the emitted ESM package the way a consumer would, and fail if it does
// not actually resolve. Compiling is not the same as importing: a wrong export
// name, a relative import still pointing at .jsx, or a missing barrel entry all
// compile fine and only surface here.
//
//   node scripts/build_npm.mjs && node scripts/check_npm_package.mjs

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PUBLIC_HELPERS } from './public_helpers.mjs';
import { resolvesByName } from './resolve_specifier.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = p => pathToFileURL(path.join(ROOT, 'dist', p)).href;

// forwardRef components are objects carrying $$typeof, not functions.
const renderable = v => typeof v === 'function' || (v && typeof v === 'object' && v.$$typeof);

const MUST_EXPORT = [
  'Button', 'Input', 'Field', 'FieldLabel', 'Table', 'Toaster', 'DropdownMenu', 'Checkbox',
  'Dialog', 'Portal', 'Tooltip', 'Combobox',
];

const barrel = await import(dist('index.js'));
const missing = MUST_EXPORT.filter(n => !renderable(barrel[n]));
if (missing.length) {
  console.error('missing or unrenderable exports:', missing.join(', '));
  process.exit(1);
}
for (const helper of PUBLIC_HELPERS.filter(name => name !== 'toast')) {
  if (typeof barrel[helper] !== 'function') {
    console.error(`missing public style helper: ${helper}`);
    process.exit(1);
  }
}
if (!barrel.toast || typeof barrel.toast.add !== 'function' || typeof barrel.toast.close !== 'function' || typeof barrel.toast.promise !== 'function') {
  console.error('missing public Toast manager');
  process.exit(1);
}

// A component must not read its CSS string at runtime: the npm build moves that string into the static stylesheet. SiteHeader
// once did (for its fold) and threw on import. Render it from the built module, with the default fold and a wider one.
{
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createElement } = await import('react');
  const { SiteHeader } = await import(dist('marketing/SiteHeader.js'));
  const plain = renderToStaticMarkup(createElement(SiteHeader, { brand: 'K' }));
  const wide = renderToStaticMarkup(createElement(SiteHeader, { brand: 'K', fold: 899 }));
  const foldFile = path.join(ROOT, 'dist', 'site-header-folds', '899.css');
  if (!plain.includes('data-fold="859"') || !wide.includes('data-fold="899"') || wide.includes('<style') || !fs.existsSync(foldFile)) {
    console.error('dist/marketing/SiteHeader.js does not render its fold (859 by default, 899 when asked, with no <style> element), or dist/site-header-folds/899.css is missing');
    process.exit(1);
  }
}

// Deep imports must be checked THROUGH the package name, not by file path.
// Importing dist/forms/Button.js directly bypasses the "exports" map entirely,
// which is how a broken map shipped: './*' appended .js, so the documented
// '@efolusi/meridian/forms/Button.js' resolved to forms/Button.js.js and threw
// for every consumer, while this check stayed green.
// Symlink the built package into a temp node_modules so Node resolves it by
// name and applies exports exactly as it would after npm install.
const sandbox = path.join(ROOT, '.check-pkg-sandbox');
fs.rmSync(sandbox, { recursive: true, force: true });
fs.mkdirSync(path.join(sandbox, 'node_modules', '@efolusi'), { recursive: true });
fs.symlinkSync(path.join(ROOT, 'dist'), path.join(sandbox, 'node_modules', '@efolusi', 'meridian'), 'dir');
fs.writeFileSync(path.join(sandbox, 'package.json'), '{"type":"module"}\n');

const NAME = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'package.json'), 'utf8')).name;
const probe = path.join(sandbox, 'probe.mjs');

try {
  const specs = [
    `${NAME}`,
    `${NAME}/package.json`,
    // both spellings, because both appear in the docs and in the wild
    `${NAME}/forms/Button.js`, `${NAME}/forms/Button`,
    `${NAME}/data/Table.js`, `${NAME}/data/Table`,
    `${NAME}/overlay/Portal.js`, `${NAME}/feedback/Toast.js`,
    // the stylesheets: everything, the base, the tokens alone, and one component's file
    `${NAME}/styles.css`, `${NAME}/base.css`, `${NAME}/tokens.css`, `${NAME}/components.css`,
    `${NAME}/forms/Button.css`, `${NAME}/navigation/SkipLink.css`, `${NAME}/tokens/base.css`,
    // one icon, and every icon by name
    `${NAME}/icons/check.js`, `${NAME}/icons/arrow-right.js`, `${NAME}/icons/IconNames.js`,
  ];
  const unresolvable = [];
  for (const s of specs) if (!(await resolvesByName(sandbox, s))) unresolvable.push(s);
  if (unresolvable.length) {
    console.error('these specifiers do not resolve through the package "exports" map:');
    for (const s of unresolvable) console.error(`  ${s}`);
    process.exit(1);
  }

  // and they must actually export something usable
  for (const s of [`${NAME}/forms/Button.js`, `${NAME}/data/Table.js`, `${NAME}/overlay/Portal.js`]) {
    fs.writeFileSync(probe, `export * from ${JSON.stringify(s)};\n`);
    const mod = await import(pathToFileURL(probe).href + `?u=${s}`);
    if (!Object.values(mod).some(renderable)) {
      console.error('deep import exported nothing renderable:', s);
      process.exit(1);
    }
  }

  // A glyph is the icon's markup with the brand the npm Icon checks; IconNames is a component.
  fs.writeFileSync(probe, `export * from ${JSON.stringify(`${NAME}/icons/check.js`)};\nexport * from ${JSON.stringify(`${NAME}/icons/IconNames.js`)};\n`);
  const icons = await import(pathToFileURL(probe).href + '?u=glyph');
  if (!icons.checkGlyph || icons.checkGlyph.name !== 'check' || !/^<svg[\s>]/.test(icons.checkGlyph.svg) || icons.checkGlyph[Symbol.for('@efolusi/meridian:glyph')] !== true) {
    console.error(`${NAME}/icons/check.js must export checkGlyph: the check icon's markup, branded`);
    process.exit(1);
  }
  if (typeof icons.IconNames !== 'function') {
    console.error(`${NAME}/icons/IconNames.js must export the IconNames component`);
    process.exit(1);
  }

  // MD21: server layouts (a Next.js App Router layout, Astro) import the theme contract
  // without React and without a client directive, through its own subpath.
  fs.writeFileSync(probe, `export * from ${JSON.stringify(`${NAME}/theme`)};\n`);
  const theme = await import(pathToFileURL(probe).href + '?u=theme');
  const themeSource = fs.readFileSync(path.join(ROOT, 'dist', 'browser', 'theme.js'), 'utf8');
  if (typeof theme.themeInitScript !== 'function' || theme.themeInitScript() !== barrel.themeInitScript()) {
    console.error(`${NAME}/theme must export the same themeInitScript() as the main entry`);
    process.exit(1);
  }
  if (/['"]use client['"]|from ['"]react/.test(themeSource)) {
    console.error(`${NAME}/theme must stay server-safe: no "use client" and no React import`);
    process.exit(1);
  }

  // Middleware and Workers import the language rule through its own subpath.
  fs.writeFileSync(probe, `export * from ${JSON.stringify(`${NAME}/lang`)};\n`);
  const lang = await import(pathToFileURL(probe).href + '?u=lang');
  if (typeof lang.chooseLanguage !== 'function' || typeof lang.languageCookie !== 'function' || typeof lang.guessRedirectHeaders !== 'function') {
    console.error(`${NAME}/lang must export chooseLanguage, languageCookie and guessRedirectHeaders`);
    process.exit(1);
  }
} finally {
  fs.rmSync(sandbox, { recursive: true, force: true });
}

// The static component stylesheet must carry every source literal byte for
// byte, and the modules must no longer carry any of them. Count-parity is not
// enough: a truncated extraction passes a count check and ships broken styling.
{
  const componentsCss = path.join(ROOT, 'dist', 'components.css');
  if (!fs.existsSync(componentsCss)) {
    console.error('dist/components.css is missing — SSR consumers get unstyled components');
    process.exit(1);
  }
  const cssText = fs.readFileSync(componentsCss, 'utf8');
  const missing = [];
  let literals = 0;
  for (const group of fs.readdirSync(path.join(ROOT, 'components'), { withFileTypes: true })) {
    if (!group.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(ROOT, 'components', group.name))) {
      if (!f.endsWith('.jsx')) continue;
      const src = fs.readFileSync(path.join(ROOT, 'components', group.name, f), 'utf8');
      const m = src.match(/const CSS = `([\s\S]*?)`;/);
      if (!m) continue;
      literals++;
      if (!cssText.includes(m[1].replace(/\s+$/, ''))) missing.push(`components/${group.name}/${f}`);
    }
  }
  if (missing.length) {
    console.error(`components.css is missing the CSS of ${missing.length} source(s): ${missing.slice(0, 3).join(', ')}`);
    process.exit(1);
  }
  // and the compiled modules must not inject: no CSS literal, no call
  const stillInjecting = [];
  for (const group of fs.readdirSync(path.join(ROOT, 'dist'), { withFileTypes: true })) {
    if (!group.isDirectory() || group.name === 'assets' || group.name === 'tokens') continue;
    for (const f of fs.readdirSync(path.join(ROOT, 'dist', group.name))) {
      if (!f.endsWith('.js')) continue;
      const js = fs.readFileSync(path.join(ROOT, 'dist', group.name, f), 'utf8');
      if (/const CSS = `/.test(js) || /\binjectEfCss\(['"`]/.test(js)) stillInjecting.push(`${group.name}/${f}`);
    }
  }
  if (stillInjecting.length) {
    console.error(`runtime CSS injection survived in ${stillInjecting.length} module(s): ${stillInjecting.slice(0, 3).join(', ')}`);
    process.exit(1);
  }
  if (!fs.readFileSync(path.join(ROOT, 'dist', 'styles.css'), 'utf8').includes('@import "./components.css";')) {
    console.error('dist/styles.css does not import components.css — the documented single import would ship tokens only');
    process.exit(1);
  }
  console.log(`components.css carries all ${literals} source CSS literals; modules are injection-free`);
}

// A bare @import is a valid relative URL to a browser, so the CDN path never
// noticed, but a bundler CSS pipeline may read it as a module request into
// node_modules. Reported from a real downstream build. './' works everywhere.
const bareImports = [];
const listCss = (dir, base = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? listCss(path.join(dir, e.name), `${base}${e.name}/`) : e.name.endsWith('.css') ? [`${base}${e.name}`] : []);
const unresolvedImports = [];
for (const rel of listCss(path.join(ROOT, 'dist'))) {
  const p = path.join(ROOT, 'dist', rel);
  // An @import inside a comment (a usage example) is not one.
  for (const [, spec] of fs.readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@import\s+['"]([^'"]+)['"]/g)) {
    if (!/^(\.|https?:|\/)/.test(spec)) bareImports.push(`${rel} -> @import "${spec}"`);
    else if (spec.startsWith('.') && !fs.existsSync(path.join(path.dirname(p), spec))) unresolvedImports.push(`${rel} -> @import "${spec}"`);
  }
}
if (unresolvedImports.length) {
  console.error('CSS imports a file the package does not ship:');
  for (const b of unresolvedImports) console.error(`  ${b}`);
  process.exit(1);
}
if (bareImports.length) {
  console.error('CSS uses bare @import specifiers (prefix with "./"):');
  for (const b of bareImports) console.error(`  ${b}`);
  process.exit(1);
}

// 68 of the components render an Icon. The npm build inlines the SVG sources,
// so a missing icon is a blank box with no error — exactly what shipped in 1.5.0.
const repoIcons = fs.readdirSync(path.join(ROOT, 'assets', 'icons')).filter(f => f.endsWith('.svg')).length;
const svgModule = path.join(ROOT, 'dist', 'icons', '_svg.js');
if (!fs.existsSync(svgModule)) {
  console.error('icons/_svg.js missing — the package would render every icon blank');
  process.exit(1);
}
const shippedIcons = Object.keys((await import(pathToFileURL(svgModule).href)).SVGS).length;
if (shippedIcons !== repoIcons) {
  console.error(`icon count mismatch: ${repoIcons} in assets/icons, ${shippedIcons} inlined in the package`);
  process.exit(1);
}
const glyphModules = fs.readdirSync(path.join(ROOT, 'dist', 'icons')).filter(f => /^[a-z0-9-]+\.js$/.test(f) && f !== '_svg.js').length;
if (glyphModules !== repoIcons) {
  console.error(`glyph module count mismatch: ${repoIcons} in assets/icons, ${glyphModules} icons/<name>.js in the package`);
  process.exit(1);
}

// Every component calls hooks. Without the directive, a Next.js App Router
// Server Component importing this package is a build error.
const noDirective = [];
for (const group of fs.readdirSync(path.join(ROOT, 'dist'), { withFileTypes: true })) {
  // browser/ holds plain scripts for pages without React, not components.
  if (!group.isDirectory() || group.name.startsWith('assets') || group.name === 'tokens' || group.name === 'browser') continue;
  for (const f of fs.readdirSync(path.join(ROOT, 'dist', group.name))) {
    if (!f.endsWith('.js') || f === '_svg.js') continue;
    const head = fs.readFileSync(path.join(ROOT, 'dist', group.name, f), 'utf8').slice(0, 40);
    if (!/^['"]use client['"]/.test(head)) noDirective.push(`${group.name}/${f}`);
  }
}
if (noDirective.length) {
  console.error(`${noDirective.length} module(s) missing the "use client" directive, e.g. ${noDirective.slice(0, 3).join(', ')}`);
  process.exit(1);
}

// A "license": "Apache-2.0" field is metadata; the Apache-2.0 grant itself requires the licence
// text to ship with the code. THIRD_PARTY_NOTICES covers the redistributed fonts.
const missingLegal = ['LICENSE', 'THIRD_PARTY_NOTICES.md']
  .filter(f => !fs.existsSync(path.join(ROOT, 'dist', f)));
if (missingLegal.length) {
  console.error('legal texts missing from the package:', missingLegal.join(', '));
  process.exit(1);
}

// Every asset the CSS references must actually be in the tarball. A dangling
// url() is not a cosmetic miss: Vite and webpack fail the build outright when
// they cannot resolve one, so shipping tokens/fonts.css without the fonts next
// to it breaks every bundler consumer on import.
const cssFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(ROOT, 'dist', dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) walk(rel);
    else if (e.name.endsWith('.css')) cssFiles.push(rel);
  }
})('');

const dangling = [];
for (const rel of cssFiles) {
  const css = fs.readFileSync(path.join(ROOT, 'dist', rel), 'utf8');
  for (const [, url] of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
    if (/^(data:|https?:|\/\/)/.test(url)) continue;
    const target = path.resolve(path.dirname(path.join(ROOT, 'dist', rel)), url.split(/[?#]/)[0]);
    if (!fs.existsSync(target)) dangling.push(`${rel} -> ${url}`);
  }
}
if (dangling.length) {
  console.error('CSS references assets missing from the package:');
  for (const d of dangling) console.error(`  ${d}`);
  process.exit(1);
}

// internal helpers must NOT be on the public barrel
const leaked = ['injectEfCss', 'mergeRefs', 'useAnchoredStyle', 'useFieldProps'].filter(n => n in barrel);
if (leaked.length) {
  console.error('internal helpers leaked onto the package barrel:', leaked.join(', '));
  process.exit(1);
}

// The type barrel re-exports every .d.ts; the runtime barrel is a filtered list.
// Every value the types declare must exist at runtime, or consumer bundlers fail.
{
  const ts = createRequire(import.meta.url)('typescript');
  const entry = path.join(ROOT, 'dist', 'index.d.ts');
  const program = ts.createProgram([entry], {
    noEmit: true, jsx: ts.JsxEmit.React, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'],
  });
  const checker = program.getTypeChecker();
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(entry));
  if (!moduleSymbol) {
    console.error('dist/index.d.ts is not a module');
    process.exit(1);
  }
  const typedValues = checker.getExportsOfModule(moduleSymbol)
    .filter(symbol => {
      const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      return target.flags & ts.SymbolFlags.Value;
    })
    .map(symbol => symbol.name);
  if (!typedValues.length) {
    console.error('dist/index.d.ts declares no values; the type barrel is empty or unresolvable');
    process.exit(1);
  }
  const untyped = typedValues.filter(name => !(name in barrel)).sort();
  if (untyped.length) {
    console.error(`dist/index.d.ts declares ${untyped.length} value(s) that dist/index.js does not export: ${untyped.join(', ')}`);
    console.error('add them to scripts/public_helpers.mjs, or stop exporting them from the component .d.ts');
    process.exit(1);
  }
  console.log(`all ${typedValues.length} values the type barrel declares exist at runtime`);
}

console.log(`dist/ imports cleanly: ${Object.keys(barrel).length} exports, deep imports resolve, ${cssFiles.length} css files with no dangling assets, no internals leaked`);
