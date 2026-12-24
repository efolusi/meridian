// Real Chromium: a page on base.css plus the CSS files of its components looks the same as the page on styles.css.
//
// Every site demo (site/examples/*.jsx) is rendered on the server from the npm build (dist/), once, with no script on
// the page: the server-rendered page a browser shows before any JavaScript runs. A demo that fails to render there
// fails the check. Each example group then loads five ways, each compared pixel by pixel with the first:
//   - full:     styles.css, the one-line choice;
//   - light:    base.css, then the CSS file of each component the group's demos use (a <link> each, so a file that two
//               components import loads twice, the case of a page that imports a component twice);
//   - reversed: the same files with base.css last, as when a layout imports a component before its global stylesheet;
//   - full and reversed again, each with a Tailwind-style preflight layer (`@layer base`) between them and base.css:
//     every component file opens with the layer order of tokens/layers.css, so preflight stays below meridian.
// Each is captured in light and dark at 1280 px, and in light at 390 and 320 px; a group that differs is named with
// the demo whose box differs. Two more pages:
//   - a second component later: a page on base.css and SkipLink.css that gains Button.css and a Button after load
//     looks the same as the same markup on styles.css;
//   - strict CSP: a page of components on base.css and their CSS files, served with `style-src 'self'`, shows no
//     violation and its Button takes its CSS.
// It also renders every demo in a process of its own that imports only the modules the demo uses, as a page does, under
// an <IconNames> that notes every name asked of it, and fails on a name the demo's own source does not pass: a
// component that draws an icon by name instead of passing its glyph.
//
//   node scripts/build_npm.mjs && node scripts/check_light_pages.mjs [playwright entrypoint]
// EXECUTABLE_PATH picks the browser; SHOTS=<dir> keeps the pictures and the diffs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { CAPTURE_CSS, settleForCapture } from './capture_settle.mjs';

const require = createRequire(import.meta.url);
const Babel = require('@babel/standalone');
const React = require('react');
const { renderToString } = require('react-dom/server');
const { chromium } = await import(process.argv[2] || 'playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';
const MODES = [
  { theme: 'light', width: 1280 },
  { theme: 'dark', width: 1280 },
  { theme: 'light', width: 390 },
  { theme: 'light', width: 320 },
];
const NS = 'EfolusiDesignSystem_4ffc3d';

if (!fs.existsSync(path.join(DIST, 'base.css'))) {
  console.error('dist/base.css is missing: run node scripts/build_npm.mjs first');
  process.exit(1);
}

const ns = await import(pathToFileURL(path.join(DIST, 'index.js')).href);
const { IconNames } = await import(pathToFileURL(path.join(DIST, 'icons', 'IconNames.js')).href);
// Which module holds each export: the barrel's lines, `export { A, B } from './group/Name.js';`.
const moduleOf = new Map();
for (const [, names, file] of fs
  .readFileSync(path.join(DIST, 'index.js'), 'utf8')
  .matchAll(/export \{ ([^}]+) \} from '\.\/([^']+)\.js';/g))
  for (const n of names.split(',')) moduleOf.set(n.trim(), file);

// The demos, as the smoke page reads them.
const demos = [];
for (const f of fs.readdirSync(path.join(ROOT, 'site', 'examples')).sort()) {
  if (!f.endsWith('.jsx')) continue;
  const group = f.slice(0, -4);
  for (const chunk of fs
    .readFileSync(path.join(ROOT, 'site', 'examples', f), 'utf8')
    .split('// @demo ')
    .slice(1)) {
    const m = chunk.match(/export function (\w+)/);
    if (!m) continue;
    const code = chunk.slice(chunk.indexOf('\n') + 1).replace('export function', 'function');
    const used = new Set();
    for (const [, list] of code.matchAll(new RegExp(`const\\s*\\{([^}]*)\\}\\s*=\\s*window\\.${NS}`, 'g')))
      for (const n of list.split(',')) used.add(n.split(':')[0].trim());
    for (const [, n] of code.matchAll(new RegExp(`window\\.${NS}\\.(\\w+)`, 'g'))) used.add(n);
    demos.push({ group, exp: m[1], code, used: [...used].filter((n) => moduleOf.has(n)) });
  }
}

// Server render. The demos read the namespace off `window`; here it is the npm barrel, and nothing else is on it.
const fakeWindow = { [NS]: ns };
function renderDemo(d) {
  const js = Babel.transform(d.code, { presets: ['react'] }).code;
  const Comp = new Function('React', 'window', `${js}\nreturn ${d.exp};`)(React, fakeWindow);
  const el = React.createElement(Comp);
  return renderToString(React.createElement(IconNames, null, el));
}

// One demo alone: a fresh process imports only the modules of the components it uses (their deep paths) and renders it
// under an IconNames whose map notes each name asked of it. The names a component asks for are names it should not pass.
const ALONE = `
import { createRequire } from 'node:module';
import { launchOptions } from './chrome_launch.mjs';
const require = createRequire(process.env.ROOT + '/package.json');
const React = require('react');
const { renderToString } = require('react-dom/server');
const Babel = require('@babel/standalone');
const { iconNamesContext } = await import(process.env.ROOT + '/dist/icons/Icon.js');
const { SVGS } = await import(process.env.ROOT + '/dist/icons/_svg.js');
const d = JSON.parse(process.env.DEMO);
const ns = {};
for (const [name, file] of d.modules) ns[name] = (await import(process.env.ROOT + '/dist/' + file + '.js'))[name];
const asked = [];
const names = new Proxy(SVGS, { getOwnPropertyDescriptor(t, k) { asked.push(String(k)); return Reflect.getOwnPropertyDescriptor(t, k); } });
console.error = () => {};
try {
  const js = Babel.transform(d.code, { presets: ['react'] }).code;
  const el = React.createElement(new Function('React', 'window', js + '\\nreturn ' + d.exp + ';')(React, { ${NS}: ns }));
  renderToString(React.createElement(iconNamesContext.Provider, { value: names }, el));
} catch (e) { asked.push('(threw: ' + String(e.message || e).split('\\n')[0] + ')'); }
process.stdout.write(JSON.stringify(asked));
`;
function namesAskedAlone(d) {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', ALONE], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ROOT,
      DEMO: JSON.stringify({ code: d.code, exp: d.exp, modules: d.used.map((n) => [n, moduleOf.get(n)]) }),
    },
  });
  try {
    return JSON.parse(r.stdout);
  } catch {
    return [`(the demo did not run alone: ${r.stderr.split('\n')[0]})`];
  }
}

const problems = [];
const failedToRender = [];
const missedIcons = [];
const origError = console.error;
for (const d of demos) {
  console.error = () => {};
  try {
    d.html = renderDemo(d);
  } catch (e) {
    failedToRender.push(`${d.group}#${d.exp}: ${String(e.message || e).split('\n')[0]}`);
  } finally {
    console.error = origError;
  }
  for (const name of new Set(namesAskedAlone(d)))
    if (!new RegExp(`['"]${name.replace(/[^a-z0-9-]/g, '')}['"]`).test(d.code) || name.startsWith('('))
      missedIcons.push(`${d.group}#${d.exp}: ${name}`);
}
if (missedIcons.length)
  problems.push(`icons a component drew by name instead of passing its glyph:\n    ${missedIcons.join('\n    ')}`);
if (failedToRender.length)
  problems.push(`demos that do not render on the server:\n    ${failedToRender.join('\n    ')}`);
const rendered = demos.filter((d) => d.html !== undefined);

const PAGE_CSS =
  'body{margin:0;font-family:var(--font-sans);background:var(--surface-page);color:var(--text-primary)}' +
  '.demo{border-bottom:1px solid var(--border-default);padding:18px 22px}' +
  '.demo h4{margin:0 0 10px;font:600 12px var(--font-mono);color:var(--text-muted)}';
const links = (hrefs) =>
  hrefs.map((h) => `<link rel="stylesheet" href="${h.startsWith('/') ? h : `/dist/${h}`}">`).join('');
// What Tailwind's preflight does to the elements a component styles, in the layer Tailwind v4 puts it in.
const PREFLIGHT =
  '@layer base{*,::after,::before{box-sizing:border-box;border:0 solid;margin:0;padding:0}' +
  'button,input,select,textarea{font:inherit;color:inherit;background-color:transparent;border-radius:0}' +
  'a{color:inherit;text-decoration:inherit}h1,h2,h3,h4,h5,h6{font-size:inherit;font-weight:inherit}ol,ul{list-style:none}' +
  'img,svg{display:block;vertical-align:middle}}';
const VARIANTS = ['light', 'reversed', 'full-preflight', 'reversed-preflight'];
const doc = (theme, sheets, body) =>
  `<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8"><title>light pages</title>` +
  `<meta name="viewport" content="width=device-width,initial-scale=1"><style>${PAGE_CSS}\n${CAPTURE_CSS}</style>${links(sheets)}</head><body>${body}</body></html>`;

const pages = new Map(); // path -> { html, headers }
const groups = [...new Set(rendered.map((d) => d.group))];
for (const group of groups) {
  const list = rendered.filter((d) => d.group === group);
  const body = list
    .map(
      (d) =>
        `<div class="demo" data-demo="${d.exp}"${d.code.includes('// @live') ? ' data-live' : ''}><h4>${group}#${d.exp}</h4><div>${d.html}</div></div>`,
    )
    .join('');
  const own = [...new Set(list.flatMap((d) => d.used.map((n) => `${moduleOf.get(n)}.css`)))].sort();
  for (const { theme } of MODES) {
    pages.set(`/full/${group}-${theme}.html`, { html: doc(theme, ['styles.css'], body) });
    pages.set(`/light/${group}-${theme}.html`, { html: doc(theme, ['base.css', ...own], body) });
    pages.set(`/reversed/${group}-${theme}.html`, { html: doc(theme, [...own, 'base.css'], body) });
    pages.set(`/full-preflight/${group}-${theme}.html`, { html: doc(theme, ['styles.css', '/preflight.css'], body) });
    pages.set(`/reversed-preflight/${group}-${theme}.html`, {
      html: doc(theme, [...own, '/preflight.css', 'base.css'], body),
    });
  }
}
// A second component later, and strict CSP.
const later =
  (ns.Button &&
    ns.SkipLink &&
    renderToString(
      React.createElement(
        'main',
        null,
        React.createElement(ns.SkipLink, { href: '#main' }),
        React.createElement('div', { id: 'later' }, React.createElement(ns.Button, { variant: 'primary' }, 'Save')),
      ),
    )) ||
  '';
pages.set('/full/later-light.html', { html: doc('light', ['styles.css'], later) });
pages.set('/light/later-light.html', {
  html: doc('light', ['base.css', 'navigation/SkipLink.css'], later).replace(
    '</body>',
    `<script>window.addLater=()=>new Promise(r=>{const l=document.createElement('link');l.rel='stylesheet';l.href='/dist/forms/Button.css';l.onload=r;document.head.appendChild(l);});</script></body>`,
  ),
});
const cspBody = renderToString(
  React.createElement(
    'main',
    null,
    React.createElement(ns.SkipLink, { href: '#main' }),
    React.createElement(ns.Button, { variant: 'primary', id: 'csp-button' }, 'Save'),
    React.createElement(ns.Badge, null, 'New'),
    React.createElement(ns.Card, null, 'A card'),
  ),
);
pages.set('/light/csp.html', {
  html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>csp</title>${links(['base.css', 'navigation/SkipLink.css', 'forms/Button.css', 'display/Badge.css', 'display/Card.css'])}</head><body>${cspBody}</body></html>`,
  headers: {
    'content-security-policy':
      "default-src 'self'; style-src 'self'; script-src 'none'; font-src 'self'; img-src 'self' data:",
  },
});

const TYPES = { '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.js': 'text/javascript' };
const browser = await chromium.launch(launchOptions());
const shoot = async (page, url, width, extra) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(ORIGIN + url);
  if (extra) await extra(page);
  await settleForCapture(page);
  return PNG.sync.read(await page.screenshot({ fullPage: true }));
};
let compared = 0;
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.route(`${ORIGIN}/**`, async (route) => {
    const p = new URL(route.request().url()).pathname;
    if (pages.has(p)) {
      const { html, headers } = pages.get(p);
      return route.fulfill({ status: 200, contentType: 'text/html', body: html, headers });
    }
    if (p === '/preflight.css') return route.fulfill({ status: 200, contentType: 'text/css', body: PREFLIGHT });
    if (p.startsWith('/dist/')) {
      const file = path.join(DIST, p.slice(6));
      if (file.startsWith(DIST) && fs.existsSync(file))
        return route.fulfill({
          status: 200,
          contentType: TYPES[path.extname(file)] || 'application/octet-stream',
          body: fs.readFileSync(file),
        });
    }
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  const cspErrors = [];
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) cspErrors.push(m.text());
  });
  const save = (name, png) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    fs.writeFileSync(path.join(SHOTS, name), PNG.sync.write(png));
  };
  const compare = async (label, a, b, file) => {
    compared += 1;
    if (a.width !== b.width || a.height !== b.height)
      return `${label}: size ${a.width}x${a.height} on styles.css, ${b.width}x${b.height} on the component files`;
    const diff = new PNG({ width: a.width, height: a.height });
    const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
    if (!n) return '';
    save(`${file}.diff.png`, diff);
    return `${label}: ${n} pixels differ`;
  };
  for (const group of groups) {
    for (const { theme, width } of MODES) {
      const file = `${group}-${theme}-${width}`;
      const boxes = () =>
        page.$$eval('[data-demo]', (els) => els.map((e) => [e.dataset.demo, e.getBoundingClientRect().height]));
      const a = await shoot(page, `/full/${group}-${theme}.html`, width);
      const boxesA = await boxes();
      save(`${file}-full.png`, a);
      let pre = null;
      for (const variant of VARIANTS) {
        // the preflight variants compare with the full page under the same preflight
        if (variant === 'full-preflight') {
          pre = await shoot(page, `/full-preflight/${group}-${theme}.html`, width);
          continue;
        }
        const base = variant === 'reversed-preflight' ? pre : a;
        const b = await shoot(page, `/${variant}/${group}-${theme}.html`, width);
        const boxesB = await boxes();
        save(`${file}-${variant}.png`, b);
        const problem = await compare(`${group} ${theme} ${width}px ${variant}`, base, b, `${file}-${variant}`);
        if (problem) {
          const moved =
            variant === 'reversed-preflight'
              ? []
              : boxesA.filter(([, h], i) => boxesB[i] && boxesB[i][1] !== h).map(([d]) => d);
          problems.push(`${problem}${moved.length ? ` (demos whose box differs: ${moved.join(', ')})` : ''}`);
        }
      }
    }
  }
  const laterA = await shoot(page, '/full/later-light.html', 1280);
  const laterB = await shoot(page, '/light/later-light.html', 1280, (p) => p.evaluate(() => window.addLater()));
  const laterProblem = await compare('a second component imported later', laterA, laterB, 'later');
  if (laterProblem) problems.push(laterProblem);
  await page.goto(`${ORIGIN}/light/csp.html`);
  await settleForCapture(page);
  const display = await page.$eval('#csp-button', (e) => getComputedStyle(e).display);
  if (display !== 'inline-flex') problems.push(`strict CSP: the Button is not styled (display ${display})`);
  if (cspErrors.length) problems.push(`strict CSP: ${cspErrors.length} violation(s): ${cspErrors[0]}`);
} finally {
  await browser.close();
}

console.log(
  `light pages: ${rendered.length}/${demos.length} demos rendered on the server, ${groups.length} groups, ${compared} picture pairs compared`,
);
if (problems.length) {
  console.error(`light pages:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(
  "light pages: base.css plus the components' CSS looks the same as styles.css, in either order and under a preflight layer; strict CSP and a later import hold",
);
