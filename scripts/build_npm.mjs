// Emit a publishable ESM package into dist/.
//
// The CDN bundle attaches everything to one global, which is right for the
// zero-build path and useless to anyone with a bundler: no tree-shaking, no
// per-component imports, no types resolution. This compiles the same sources
// into real ES modules, keeping the directory shape so `@efolusi/meridian/forms/Button`
// works alongside the root barrel.
//
//   node scripts/build_npm.mjs          # write dist/
//   node scripts/build_npm.mjs --check  # verify dist/ matches the sources
//
// react and react-dom stay peer dependencies — the package must never bundle
// its own copy, or a consumer ends up with two Reacts and broken hooks.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PUBLIC_HELPERS as PUBLIC_HELPER_NAMES } from './public_helpers.mjs';
import { componentCssFiles } from './component_css.mjs';
import { SOURCE as GLYPH_SOURCE, glyphFiles, iconNames, readSvgs, splitGlyphImports } from './icon_glyphs.mjs';

const require = createRequire(import.meta.url);
const Babel = require('@babel/standalone');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const CHECK = process.argv.includes('--check');
const PUBLIC_HELPERS = new Set(PUBLIC_HELPER_NAMES);

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = JSON.parse(fs.readFileSync(path.join(ROOT, '_ds_manifest.json'), 'utf8')).version;
const ICON_NAMES = iconNames(ROOT);

function sources() {
  const out = [];
  for (const group of fs.readdirSync(path.join(ROOT, 'components')).sort()) {
    const dir = path.join(ROOT, 'components', group);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      // Every glyph in one module is the sources' form; the package ships one module per icon instead (below).
      if (f.endsWith('.jsx') && `components/${group}/${f}` !== GLYPH_SOURCE) out.push({ group, name: f.replace(/\.jsx$/, '') });
    }
  }
  return out;
}

/**
 * Compile one .jsx to ESM: rewrite relative .jsx imports to .js, and strip the
 * runtime CSS layer. The npm package ships all component CSS statically, in
 * components.css (imported by styles.css) and in one file per component, so the
 * injected copies would be the same rules a second time, as uncacheable JS
 * strings that also run injection work on every component's first render. The
 * CDN bundle keeps injection; only this build strips it.
 *
 * A component imports the glyphs it draws from runtime/glyphs.jsx; here each
 * becomes an import of that icon's own module (scripts/icon_glyphs.mjs), so a
 * page carries those glyphs and no others.
 */
function compile(rel) {
  const src = splitGlyphImports(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ICON_NAMES);
  const code = Babel.transform(src, {
    presets: [['react', { runtime: 'classic' }]],
    plugins: [() => ({
      visitor: {
        ImportDeclaration(p) {
          // drop the injectEfCss specifier; the call sites are gone too
          p.node.specifiers = p.node.specifiers.filter(
            s => !(s.imported && s.imported.name === 'injectEfCss'));
          if (!p.node.specifiers.length) { p.remove(); return; }
          const v = p.node.source.value;
          if (v.startsWith('.') && v.endsWith('.jsx')) p.node.source.value = v.slice(0, -4) + '.js';
        },
        ExportNamedDeclaration(p) {
          const s = p.node.source;
          if (s && s.value.startsWith('.') && s.value.endsWith('.jsx')) s.value = s.value.slice(0, -4) + '.js';
        },
        VariableDeclaration(p) {
          // the `const CSS = \`...\`` literal, now redundant with components.css
          if (p.parent.type !== 'Program') return;
          if (p.node.declarations.length === 1 && p.node.declarations[0].id.name === 'CSS') p.remove();
        },
        ExpressionStatement(p) {
          const e = p.node.expression;
          if (e.type === 'CallExpression' && e.callee.type === 'Identifier' && e.callee.name === 'injectEfCss') p.remove();
        },
      },
    })],
  }).code;
  // Every component calls hooks, so under the Next.js App Router these are
  // client components. Without the directive, importing the package from a
  // Server Component is a build error. The sources carry it (so registry copies
  // do too) and Babel keeps it; check rather than trust that.
  if (!code.startsWith("'use client';") && !code.startsWith('"use client";')) {
    throw new Error(`${rel} lost its 'use client' directive; add it as the first line of the source`);
  }
  return code;
}

const files = new Map(); // dist-relative path -> contents

for (const { group, name } of sources()) {
  files.set(`${group}/${name}.js`, compile(`components/${group}/${name}.jsx`));
  for (const [ext, target] of [['.d.ts', `${group}/${name}.d.ts`], ['.prompt.md', `${group}/${name}.prompt.md`]]) {
    const p = path.join(ROOT, 'components', group, name + ext);
    if (!fs.existsSync(p)) continue;
    const text = fs.readFileSync(p, 'utf8');
    // A type import names the source path ('../icons/Icon.jsx'); the package ships Icon.js and Icon.d.ts, no .jsx.
    files.set(target, ext === '.d.ts' ? text.replace(/(from\s+'\.{1,2}\/[^']*)\.jsx'/g, "$1.js'") : text);
  }
}

// Icons.
// The CDN build fetches each SVG at runtime, deriving a base URL from the
// <script src=".._ds_bundle.js"> tag on the page. That tag only exists on the
// zero-build site, and the URL would depend on the app's base path, so the
// package inlines the SVGs: icons render in SSR output and need no request.
//
// Inlined as one map, every page carried every glyph (about 38 kB raw, 6.8 kB
// gzip), since `name` is a run-time string no bundler can shake. So each icon is
// also a module of its own, `icons/<name>.js` exporting `<name>Glyph`, and every
// icon prop takes a glyph: a page that passes glyphs brings those and no others.
// The components pass their own glyphs (see compile above). The npm Icon
// (scripts/npm/Icon.js) draws a name only under <IconNames>, which brings the
// whole map (icons/_svg.js, the copy-in registry's generated map).
const ICON_DIR = path.join(ROOT, 'assets', 'icons');
const SVGS = readSvgs(ROOT);
files.set('icons/_svg.js', fs.readFileSync(path.join(ROOT, 'registry', 'icons', '_svg.js'), 'utf8'));
files.set('icons/Icon.js', fs.readFileSync(path.join(ROOT, 'scripts', 'npm', 'Icon.js'), 'utf8'));
files.set('icons/IconNames.js', fs.readFileSync(path.join(ROOT, 'scripts', 'npm', 'IconNames.js'), 'utf8'));
files.set('icons/IconNames.d.ts', fs.readFileSync(path.join(ROOT, 'scripts', 'npm', 'IconNames.d.ts'), 'utf8'));
// The language choice for site middleware (scripts/npm/lang.js): no React, no "use client", safe on the edge.
files.set('lang.js', fs.readFileSync(path.join(ROOT, 'scripts', 'npm', 'lang.js'), 'utf8'));
files.set('lang.d.ts', fs.readFileSync(path.join(ROOT, 'scripts', 'npm', 'lang.d.ts'), 'utf8'));
// What a site serves to AI agents (scripts/npm/agent.js): robots, Link, Markdown, llms.txt, JSON-LD, skills index.
files.set('agent.js', fs.readFileSync(path.join(ROOT, 'scripts', 'npm', 'agent.js'), 'utf8'));
files.set('agent.d.ts', fs.readFileSync(path.join(ROOT, 'scripts', 'npm', 'agent.d.ts'), 'utf8'));
for (const [rel, text] of glyphFiles(SVGS)) files.set(rel, text);
// The icons are Lucide-derived, so their licence has to travel with them.
files.set('assets/icons/LICENSE-Lucide.txt', fs.readFileSync(path.join(ICON_DIR, 'LICENSE-Lucide.txt'), 'utf8'));

// Root barrel: every component plus explicitly public lowercase helpers.
const barrel = [];
const barrelTypes = [];
for (const { group, name } of sources()) {
  const src = fs.readFileSync(path.join(ROOT, 'components', group, `${name}.jsx`), 'utf8');
  const names = [...src.matchAll(/^export (?:function|const) (\w+)/gm)].map(m => m[1])
    .filter(n => n[0] === n[0].toUpperCase() || PUBLIC_HELPERS.has(n));
  if (!names.length) continue;
  barrel.push(`export { ${names.join(', ')} } from './${group}/${name}.js';`);
  if (fs.existsSync(path.join(ROOT, 'components', group, `${name}.d.ts`))) {
    // Point at the implementation path, not the .d.ts — TypeScript resolves the
    // sibling declaration itself, and importing a declaration file directly is
    // an error (TS2846) for anyone consuming the package's types.
    barrelTypes.push(`export * from './${group}/${name}.js';`);
  }
}
files.set('index.js', barrel.join('\n') + '\n');
files.set('index.d.ts', barrelTypes.join('\n') + '\n');

// Static component CSS.
// On the CDN path each component injects its CSS at runtime. In the npm build
// the same rules ship as one static, cacheable stylesheet: server-rendered HTML
// is styled before hydration, and the JS modules stop carrying 124 kB of CSS
// strings. Extraction is only sound while every literal is static — a `${}`
// would make the static file diverge from what injection produces, so that is
// a hard build failure, not a skip.
const cssBlocks = [];
for (const { group, name } of sources()) {
  const src = fs.readFileSync(path.join(ROOT, 'components', group, `${name}.jsx`), 'utf8');
  const m = src.match(/const CSS = `([\s\S]*?)`;/);
  if (!m) continue;
  if (m[1].includes('${')) {
    console.error(`components/${group}/${name}.jsx: CSS literal contains \${} — cannot be extracted statically.`);
    process.exit(1);
  }
  cssBlocks.push(`/* components/${group}/${name}.jsx */${m[1].replace(/\s+$/, '')}\n`);
}
// Inside the same `meridian` cascade layer the runtime injector uses, and for
// the same reason: whichever path delivers this CSS, an app's own unlayered
// rule must win a tie without doubling its selectors. The two paths must not
// disagree, or a component behaves differently on the CDN and on npm.
files.set('components.css', `@layer meridian{\n${cssBlocks.join('')}}\n`);
// The same rules as one file per component, beside its module: a page that
// imports base.css and the CSS of the components it uses ships only those
// (scripts/component_css.mjs).
for (const [rel, text] of componentCssFiles(ROOT)) files.set(rel, text);

// The stylesheets. The root styles.css is the token layer, the fonts and the
// base layer (the focus ring included); without it every component renders
// unstyled. Three entries are built from it:
//   styles.css  everything: the root file plus components.css, one line for a page that wants it all;
//   base.css    the root file alone, for a page that imports the CSS of each component it uses;
//   tokens.css  the tokens and fonts without the base layer, for a site with its own base and no component.
const rootStyles = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
files.set('styles.css', rootStyles + '@import "./components.css";\n');
files.set('base.css', rootStyles);
if (!rootStyles.includes('@import "./tokens/base.css";\n')) throw new Error('styles.css no longer imports ./tokens/base.css; update tokens.css in build_npm.mjs');
files.set('tokens.css', rootStyles.replace('@import "./tokens/base.css";\n', ''));
for (const f of fs.readdirSync(path.join(ROOT, 'tokens')).sort()) {
  if (f.endsWith('.css')) files.set(`tokens/${f}`, fs.readFileSync(path.join(ROOT, 'tokens', f), 'utf8'));
}

// The token deliverables the README advertises for Style Dictionary, Figma
// Variables and Tailwind. The preset is CommonJS (tailwind.config.js does
// require()), and dist/package.json says "type":"module", so it ships as .cjs
// or Node would parse it as ESM and throw on module.exports.
// The opt-in landing layer: page rhythm, deliberately outside the token
// contract, so a product's marketing page can match efolusi.com without
// every product re-deriving its own clamp.
files.set('landing.css', fs.readFileSync(path.join(ROOT, 'landing.css'), 'utf8'));

// The opt-in not-found layer (MD210): the rules of the shared 404 page, which only that page loads.
// They sat in tokens/base.css, which apps inline as critical CSS.
files.set('not-found.css', fs.readFileSync(path.join(ROOT, 'not-found.css'), 'utf8'));

// SiteHeader's fold per live site (2026-12-28): the 859px default is in the component's CSS, every other fold is one static
// file a site links beside it, so no site ships another site's rules.
for (const f of fs.readdirSync(path.join(ROOT, 'site-header-folds')).sort()) {
  if (f.endsWith('.css')) files.set(`site-header-folds/${f}`, fs.readFileSync(path.join(ROOT, 'site-header-folds', f), 'utf8'));
}

files.set('tokens.json', fs.readFileSync(path.join(ROOT, 'tokens.json'), 'utf8'));
files.set('tailwind.preset.cjs', fs.readFileSync(path.join(ROOT, 'tailwind.preset.js'), 'utf8'));

// The fonts the token layer actually @font-faces. Without them tokens/fonts.css
// points at ../assets/fonts/*.woff2 and nothing resolves — and an unresolvable
// url() in CSS is a hard build error in Vite and webpack, not a missing glyph.
// So the package must carry them or it breaks every bundler consumer. All three
// families are OFL, which permits redistribution provided the licence travels
// with them, so the OFL texts ship too.
const FONT_DIR = path.join(ROOT, 'assets', 'fonts');
for (const f of fs.readdirSync(FONT_DIR).sort()) {
  if (/\.(ttf|woff2?)$/.test(f)) files.set(`assets/fonts/${f}`, fs.readFileSync(path.join(FONT_DIR, f)));
  else if (f.startsWith('OFL')) files.set(`assets/fonts/${f}`, fs.readFileSync(path.join(FONT_DIR, f), 'utf8'));
}

// Apache-2.0 requires the licence text to travel with the code; a package.json field
// saying "Apache-2.0" is metadata, not the grant. THIRD_PARTY_NOTICES covers the fonts
// this package redistributes.
// Plain scripts for sites without React (browser/), shipped byte for byte so their
// published hashes stay true.
for (const f of ['theme-init.js', 'theme.js', 'theme.d.ts', 'marketing.js', 'hashes.json']) {
  files.set(`browser/${f}`, fs.readFileSync(path.join(ROOT, 'browser', f), 'utf8'));
}

for (const f of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
  files.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8'));
}

files.set('package.json', JSON.stringify({
  name: '@efolusi/meridian',
  version,
  description: 'A general-purpose open-source design system by Efolusi: accessible React components, design tokens, blocks and example apps.',
  license: 'Apache-2.0',
  homepage: 'https://meridian.efolusi.com',
  repository: { type: 'git', url: 'git+https://github.com/efolusi/meridian.git' },
  type: 'module',
  // '*.css' does not cross a directory boundary in webpack's matcher, so it
  // missed tokens/*.css entirely.
  sideEffects: ['**/*.css'],
  main: './index.js',
  types: './index.d.ts',
  exports: {
    '.': { types: './index.d.ts', default: './index.js' },
    // Every stylesheet (styles.css, base.css, tokens.css, components.css, landing.css, not-found.css and
    // <group>/<Name>.css), as published: the './*' pattern below would append .js to it. Node and the bundlers
    // prefer the longer of two patterns with the same prefix, so this one wins over './*.js' and './*'.
    './*.css': './*.css',
    './tokens/*': './tokens/*',
    // Tools read this directly; without an entry the './*' pattern rewrites it
    // to package.json.js and the read fails.
    './package.json': './package.json',
    // Explicit because the './*' pattern appends .js to anything else.
    './tokens.json': './tokens.json',
    './tailwind.preset.cjs': './tailwind.preset.cjs',
    // The usage guide of each component (<group>/<Name>.prompt.md), as published.
    './*.prompt.md': './*.prompt.md',
    // Without this the './*' pattern rewrites asset subpaths to a '.js' that
    // does not exist, so an explicit font or licence import fails.
    './assets/*': './assets/*',
    // The theme contract alone, safe to import in server code: no React, no "use client".
    './theme': { types: './browser/theme.d.ts', default: './browser/theme.js' },
    // The language choice for site middleware: no React, safe in server and edge code.
    './lang': { types: './lang.d.ts', default: './lang.js' },
    // The agent readiness helpers: no React, safe in build scripts, Workers and middleware.
    './agent': { types: './agent.d.ts', default: './agent.js' },
    // Plain scripts: no extension rewrite, so the files resolve as published.
    './browser/*': './browser/*',
    // Both spellings of a deep import must work. './*' alone appends the
    // extension, so 'forms/Button.js' resolved to forms/Button.js.js — which is
    // exactly the form the README documents. Node prefers the more specific
    // pattern, so these two coexist.
    './*.js': { types: './*.d.ts', default: './*.js' },
    './*': { types: './*.d.ts', default: './*.js' },
  },
  peerDependencies: { react: '>=18', 'react-dom': '>=18' },
  // es-toolkit comes in through recharts, which still accepts a release under the fix of a published advisory
  // (GHSA-mc5p-3gj7-h877). A direct floor makes a site's install resolve the fixed release for recharts too; an
  // `overrides` entry here would do nothing, as npm and pnpm read overrides only from the site's own manifest.
  // scripts/check_audit.mjs audits what each published package installs.
  dependencies: { recharts: '^3.8.0', 'es-toolkit': '^1.53.1' },
  keywords: ['design-system', 'react', 'components', 'accessible', 'design-tokens', 'meridian'],
}, null, 2) + '\n');

// The component count this version ships, by the rule check_public_facts.py counts the README by (components/runtime/
// holds shared helpers, not components), so the npm page and the repository README agree at every tag.
const componentCount = fs
  .readdirSync(path.join(ROOT, 'components'))
  .filter((g) => g !== 'runtime' && fs.statSync(path.join(ROOT, 'components', g)).isDirectory())
  .reduce((n, g) => n + fs.readdirSync(path.join(ROOT, 'components', g)).filter((f) => f.endsWith('.jsx')).length, 0);

files.set('README.md',
  `# @efolusi/meridian\n\n` +
  `The npm build of [Meridian](https://meridian.efolusi.com): ${componentCount} accessible React components in this version. Import the stylesheet once, then components as you need them.\n\n` +
  '```sh\n' +
  `npm install @efolusi/meridian\n` +
  '```\n\n' +
  '```js\n' +
  `import '@efolusi/meridian/styles.css';\n` +
  `import { Button, Field, FieldLabel, Input } from '@efolusi/meridian';\n` +
  '```\n\n' +
  `A whole first page that renders a form, and what you should then see: [Vite](https://github.com/efolusi/meridian/blob/main/guidelines/frameworks.md#vite-or-any-react-bundler).\n\n` +
  `A page that ships only what it uses imports the base stylesheet, the CSS file of each component it uses, and its icons one by one:\n\n` +
  '```js\n' +
  `import '@efolusi/meridian/base.css';\n` +
  `import '@efolusi/meridian/forms/Button.css';\n` +
  `import { Button } from '@efolusi/meridian/forms/Button.js';\n` +
  `import { checkGlyph } from '@efolusi/meridian/icons/check.js';\n\n` +
  `<Button iconLeft={checkGlyph}>Save</Button>;\n` +
  '```\n\n' +
  `To keep icon names (\`iconLeft="check"\`), put \`<IconNames>\` from \`@efolusi/meridian/icons/IconNames.js\` around the app once. A site with its own base and no component imports \`@efolusi/meridian/tokens.css\`.\n\n` +
  `\`react\` and \`react-dom\` 18 or later are peer dependencies. The package also installs \`recharts\`, which \`data/Chart\` imports, and \`es-toolkit\` 1.53.1 or later as a version floor for \`recharts\`. Each component ships its usage guide beside it (\`forms/Button.prompt.md\`), and the Tailwind preset is \`@efolusi/meridian/tailwind.preset.cjs\`.\n\n` +
  `Upgrades: while Meridian is used only inside Efolusi, a minor version can rename or remove a prop, token or file; a patch never does. Each such change is marked Breaking in the changelog, with before and after code in the [migration guide](https://github.com/efolusi/meridian/blob/main/guidelines/migration.md). Pin an exact version. This package ships together with \`@efolusi/meridian-tokens\`, \`@efolusi/meridian-icons\`, \`@efolusi/meridian-guard\` and \`@efolusi/meridian-cli\`, always under one version number.\n\n` +
  `Full docs, live demos and the zero-build CDN path: https://meridian.efolusi.com. Changes in each release: [CHANGELOG.md](https://github.com/efolusi/meridian/blob/main/CHANGELOG.md).\n\n` +
  `Licence: Apache-2.0 (\`LICENSE\`). The fonts and icons it carries keep their own licences (\`THIRD_PARTY_NOTICES.md\`).\n`);

if (CHECK) {
  let stale = [];
  for (const [rel, content] of files) {
    const p = path.join(DIST, rel);
    if (!fs.existsSync(p)) { stale.push(rel); continue; }
    // Font files are Buffers; comparing them as utf8 would mangle both sides.
    const same = Buffer.isBuffer(content)
      ? fs.readFileSync(p).equals(content)
      : fs.readFileSync(p, 'utf8') === content;
    if (!same) stale.push(rel);
  }
  if (stale.length) {
    console.error(`dist/ is out of date (${stale.length} file(s)), e.g. ${stale.slice(0, 3).join(', ')}`);
    console.error('run: node scripts/build_npm.mjs');
    process.exit(1);
  }
  console.log(`dist/ matches the sources (${files.size} files)`);
  process.exit(0);
}

fs.rmSync(DIST, { recursive: true, force: true });
for (const [rel, content] of files) {
  const p = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}
console.log(`dist/: ${files.size} files, @efolusi/meridian@${version}`);
