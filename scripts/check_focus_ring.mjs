// Real Chromium: the brand focus ring on every focusable element, in light, dark, more contrast (light and dark) and
// forced colours (MD342). tokens/base.css draws `outline:2px solid transparent` under `box-shadow:var(--focus-ring)` on
// every focusable element; a component keeps its own rule. This walks a page of plain elements (a link, a button, an
// input, a select, a textarea, a summary, a tabindex region) and Meridian parts (Button at an app and a page size, a
// link Badge, an Accordion trigger, a linked FeatureCard), some on a cocoa card and on the dark band, by the keyboard.
// It reads each focused element and checks:
//   - no browser ring: the outline is never `auto`;
//   - outside forced colours: a 2px gap and a 2px ring as a box-shadow, the ring 3:1 against the gap, and the ring or
//     the gap 3:1 against the ground the element sits on (the gap is the card colour, so a toned card cannot swallow it);
//   - in forced colours: a solid 2px outline in a colour that is not transparent (box-shadow is dropped there).
// Components come from _ds_bundle.js with React from node_modules, served by a route handler: no server, no network.
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser; SHOTS=<dir> saves a
// picture per mode of the focus on the plain button, the page button and the link on the cocoa card.
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

const page0 = (
  theme,
) => `<!doctype html><html data-theme="${theme}" lang="en"><head><meta charset="utf-8"><title>focus ring</title>
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.production.min.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.production.min.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;padding:24px;background:var(--surface-page);color:var(--text-primary)">
<main>
<p id="plain" style="display:flex;flex-wrap:wrap;gap:24px;align-items:center;margin:0 0 24px">
<a href="#plain" data-name="plain link">A plain link</a>
<button type="button" data-name="plain button">Plain button</button>
<input data-name="plain input" aria-label="Name" value="Text">
<select data-name="plain select" aria-label="Plan"><option>One</option></select>
<textarea data-name="plain textarea" aria-label="Note" rows="1">Note</textarea>
<details><summary data-name="plain summary">A plain summary</summary><span>More</span></details>
<span tabindex="0" data-name="tabindex region">A focusable region</span>
<span tabindex="-1" data-name="script focus">Script focus only</span>
</p>
<div id="host"></div>
</main></body></html>`;

function render() {
  const ns = window.EfolusiDesignSystem_4ffc3d;
  const h = React.createElement;
  const row = (...k) =>
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center', marginBottom: 24 } }, ...k);
  ReactDOM.createRoot(document.getElementById('host')).render(
    h(
      'div',
      null,
      row(
        h(ns.Button, { 'data-name': 'Button md' }, 'Save'),
        h(ns.Button, { size: 'page', 'data-name': 'Button page' }, 'Contact us'),
        h(ns.Button, { size: 'page-sm', variant: 'secondary', 'data-name': 'Button page-sm secondary' }, 'Sign in'),
        h(
          ns.Badge,
          { asChild: true, variant: 'link', size: 'page' },
          h('a', { href: '#host', 'data-name': 'Badge link' }, 'Notes'),
        ),
      ),
      h(
        'div',
        { style: { maxWidth: 560, marginBottom: 24 } },
        h(
          ns.Accordion,
          { type: 'single', collapsible: true },
          h(
            ns.AccordionItem,
            { value: 'a' },
            h(ns.AccordionTrigger, { 'data-name': 'Accordion trigger' }, 'What does it cost?'),
            h(ns.AccordionContent, null, 'Nothing.'),
          ),
        ),
      ),
      h(
        'div',
        { style: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 24 } },
        h(ns.FeatureCard, {
          tone: 'cocoa',
          icon: 'terminal',
          title: 'On a cocoa card',
          body: h(
            'span',
            null,
            h('a', { href: '#host', 'data-name': 'link on cocoa' }, 'A link on the card'),
            ' ',
            h('button', { type: 'button', 'data-name': 'button on cocoa' }, 'A button'),
          ),
        }),
        h(ns.FeatureCard, {
          href: '#host',
          icon: 'layers',
          title: 'A linked card',
          body: 'The whole card is the link.',
          'data-name': 'FeatureCard link',
        }),
      ),
      h(
        ns.Section,
        { tone: 'band-dark', style: { marginTop: 24, padding: 24 } },
        h('a', { href: '#host', 'data-name': 'link on the dark band' }, 'A link on the band'),
        ' ',
        h('button', { type: 'button', 'data-name': 'button on the dark band' }, 'A button'),
      ),
    ),
  );
}

// Reads the focused element: its outline, its box-shadow parts and the colour of the ground behind it.
function readFocused() {
  const el = document.activeElement;
  const cs = getComputedStyle(el);
  let p = el.parentElement;
  let ground = getComputedStyle(document.body).backgroundColor;
  while (p) {
    const b = getComputedStyle(p).backgroundColor;
    if (b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') {
      ground = b;
      break;
    }
    p = p.parentElement;
  }
  const shadows = cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/).map((s) => s.trim());
  return {
    name: el.getAttribute('data-name') || el.closest('[data-name]')?.getAttribute('data-name') || el.tagName,
    outlineStyle: cs.outlineStyle,
    outlineWidth: cs.outlineWidth,
    outlineColor: cs.outlineColor,
    shadows,
    ground,
  };
}

const rgba = (s) => {
  const m = (s.match(/[\d.]+/g) || []).map(Number);
  return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 };
};
const lum = ({ r, g, b }) =>
  [r, g, b]
    .map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [x, y] = [lum(rgba(a)), lum(rgba(b))].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
// A box-shadow part: its colour and its spread, as Chromium serialises it (`rgb(...) 0px 0px 0px 4px`).
const part = (s) => ({
  color: s.match(/rgba?\([^)]*\)/)?.[0] ?? '',
  spread: Number((s.match(/(-?[\d.]+)px(?![^]*px)/) || [])[1]),
});

const MODES = [
  { name: 'light', theme: 'light', features: [] },
  { name: 'dark', theme: 'dark', features: [] },
  { name: 'more contrast', theme: 'light', features: [{ name: 'prefers-contrast', value: 'more' }] },
  { name: 'more contrast dark', theme: 'dark', features: [{ name: 'prefers-contrast', value: 'more' }] },
  { name: 'forced colours', theme: 'light', features: [{ name: 'forced-colors', value: 'active' }], forced: true },
];
const EXPECTED = [
  'plain link',
  'plain button',
  'plain input',
  'plain select',
  'plain textarea',
  'plain summary',
  'tabindex region',
  'Button md',
  'Button page',
  'Button page-sm secondary',
  'Badge link',
  'Accordion trigger',
  'link on cocoa',
  'button on cocoa',
  'FeatureCard link',
  'link on the dark band',
  'button on the dark band',
];

const browser = await chromium.launch(
  process.env.EXECUTABLE_PATH ? { executablePath: process.env.EXECUTABLE_PATH } : {},
);
const failures = [];
const report = {};
let checked = 0;
try {
  for (const mode of MODES) {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    await page.route(`${ORIGIN}/**`, async (route) => {
      const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
      if (pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: page0(mode.theme) });
      const file = path.join(root, pathname);
      if (!file.startsWith(root)) return route.fulfill({ status: 403, body: '' });
      try {
        await route.fulfill({
          status: 200,
          contentType: types[path.extname(file)] || 'application/octet-stream',
          body: await readFile(file),
        });
      } catch {
        await route.fulfill({ status: 404, body: '' });
      }
    });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: mode.features });
    await page.goto(`${ORIGIN}/`);
    await page.evaluate(render);
    await page.waitForFunction(() => document.querySelector('.ef-feature-card'));
    await page.evaluate(() => document.fonts.ready);
    const seen = [];
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press('Tab');
      // The ring fades in with the element's own transition; read it when that has finished.
      await page.evaluate(() =>
        Promise.all(document.activeElement.getAnimations().map((a) => a.finished.catch(() => {}))),
      );
      const f = await page.evaluate(readFocused);
      if (f.name === 'BODY' || seen.some((s) => s.name === f.name)) break;
      seen.push(f);
      if (process.env.SHOTS && ['plain button', 'Button page', 'link on cocoa'].includes(f.name)) {
        await mkdir(process.env.SHOTS, { recursive: true });
        const box = await page.evaluate(() => {
          const r = document.activeElement.getBoundingClientRect();
          return { x: r.x, y: r.y + window.scrollY, width: r.width, height: r.height };
        });
        await page.screenshot({
          path: path.join(process.env.SHOTS, `focus-${mode.name.replace(/ /g, '-')}-${f.name.replace(/ /g, '-')}.png`),
          fullPage: true,
          clip: {
            x: Math.max(0, box.x - 24),
            y: Math.max(0, box.y - 24),
            width: box.width + 48,
            height: box.height + 48,
          },
        });
      }
    }
    report[mode.name] = seen;
    const names = seen.map((s) => s.name);
    for (const want of EXPECTED)
      if (!names.includes(want))
        failures.push(`${mode.name}: ${want} was not reached by Tab (order: ${names.join(' > ')})`);
    if (names.includes('script focus')) failures.push(`${mode.name}: a tabindex="-1" element took Tab focus`);
    for (const f of seen) {
      checked += 1;
      if (f.outlineStyle === 'auto') failures.push(`${mode.name}: ${f.name} draws the browser ring`);
      if (mode.forced) {
        if (f.outlineStyle !== 'solid' || f.outlineWidth !== '2px' || rgba(f.outlineColor).a === 0)
          failures.push(
            `${mode.name}: ${f.name} has no visible outline (${f.outlineStyle} ${f.outlineWidth} ${f.outlineColor})`,
          );
        continue;
      }
      const parts = f.shadows.map(part);
      const ring = parts.find((p) => p.spread === 4);
      const gap = parts.find((p) => p.spread === 2);
      if (!ring || !gap) {
        failures.push(
          `${mode.name}: ${f.name} has no 2px gap and 2px ring (${f.shadows.join(' | ') || 'no box-shadow'})`,
        );
        continue;
      }
      const ringOnGap = ratio(ring.color, gap.color);
      const onGround = Math.max(ratio(ring.color, f.ground), ratio(gap.color, f.ground));
      if (ringOnGap < 3)
        failures.push(
          `${mode.name}: ${f.name} ring ${ring.color} on its gap ${gap.color} is ${ringOnGap.toFixed(2)}:1, under 3:1`,
        );
      if (onGround < 3)
        failures.push(
          `${mode.name}: ${f.name} ring and gap on the ground ${f.ground}: best ${onGround.toFixed(2)}:1, under 3:1`,
        );
      f.ringOnGap = Number(ringOnGap.toFixed(2));
      f.onGround = Number(onGround.toFixed(2));
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (process.env.REPORT) console.log(JSON.stringify(report, null, 1));
if (failures.length) {
  console.error(failures.join('\n'));
  assert.fail(`focus ring: ${failures.length} of ${checked} focus stops failed`);
}
console.log(
  `focus ring: ${checked} focus stops passed in a real browser (${EXPECTED.length} elements; light, dark, more contrast light and dark, forced colours)`,
);
