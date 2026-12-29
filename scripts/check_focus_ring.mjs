// Real Chromium: the brand focus ring on every focusable element, in light, dark, more contrast (light and dark) and
// forced colours. tokens/base.css draws `outline:2px solid transparent` under `box-shadow:var(--focus-ring)` on
// every focusable element; a component keeps its own rule. This walks a page of plain elements (a link, a button, an
// input, a select, a textarea, a summary, a tabindex region, and three buttons with their own box-shadow: inline
// `box-shadow:none`, an inline shadow, and site CSS like the docs tabs) and Meridian parts (Button at an app and a page size, a
// link Badge, an Accordion trigger, a linked FeatureCard), some on a cocoa card and on the dark band, by the keyboard.
// A second page holds the controls that draw their ring on something else (an inner field on its group, the free
// text row of PromptSteps) and a Dialog whose panel takes the focus when it holds no control; the ring is read there.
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
import { launchOptions } from './chrome_launch.mjs';
import { oklchToRgb } from './oklch.mjs';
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
<style>.site-tab{border:0;background:none;padding:6px 10px;box-shadow:inset 0 -2px 0 var(--brand-700)}</style>
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.production.min.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.production.min.js"></script>
<script src="/node_modules/react-is/umd/react-is.production.min.js"></script>
<script src="/node_modules/recharts/umd/Recharts.js"></script>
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
<button type="button" style="box-shadow:none" data-name="button with box-shadow none">No shadow</button>
<button type="button" style="box-shadow:0 1px 2px rgba(0,0,0,.25)" data-name="button with its own shadow">Own shadow</button>
<button type="button" class="site-tab" data-name="tab with a site shadow">Code</button>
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

function renderWrapped() {
  const ns = window.EfolusiDesignSystem_4ffc3d;
  const h = React.createElement;
  const row = (...k) =>
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          gap: 24,
          alignItems: 'flex-start',
          marginBottom: 24,
          maxWidth: 640,
        },
      },
      ...k,
    );
  ReactDOM.createRoot(document.getElementById('host')).render(
    h(
      'div',
      null,
      row(
        h(
          'div',
          { style: { width: 280 } },
          h(
            ns.InputGroup,
            null,
            h(ns.InputGroupInput, { 'aria-label': 'Search', placeholder: 'Search' }),
            h(
              ns.InputGroupAddon,
              { align: 'inline-end' },
              h(ns.InputGroupText, null, '12 results'),
              h(ns.InputGroupButton, null, 'Clear'),
            ),
          ),
        ),
        h('div', { style: { width: 200 } }, h(ns.NumberInput, { label: 'Seats', min: 1, max: 50, defaultValue: 4 })),
      ),
      row(
        h(
          'div',
          { style: { width: 420 } },
          h(ns.PromptSteps, {
            steps: [{ name: 'tone', question: 'What tone?', options: ['Formal', 'Direct'], other: true }],
          }),
        ),
      ),
      row(
        h(
          ns.Questionnaire,
          { items: [{ name: 'format' }] },
          h(
            ns.QuestionnaireItem,
            { name: 'format' },
            h(ns.QuestionnaireTitle, null, 'Format'),
            h(ns.QuestionnaireChoice, { value: 'text' }, 'Text'),
          ),
        ),
      ),
      row(h(ns.PromptComposer, { defaultValue: 'Summarise this' })),
      row(h(ns.RichComposer, null)),
      row(
        h(
          ns.ChartContainer,
          { style: { width: 360, height: 140 } },
          h(
            window.Recharts.LineChart,
            { data: [{ n: 1 }, { n: 2 }], accessibilityLayer: true },
            h(window.Recharts.Line, { dataKey: 'n', isAnimationActive: false }),
          ),
        ),
      ),
      row(
        h(
          ns.Dialog,
          null,
          h(ns.DialogTrigger, { asChild: true }, h(ns.Button, { id: 'dialog-open' }, 'Open the note')),
          h(
            ns.DialogContent,
            { showCloseButton: false },
            h(
              ns.DialogHeader,
              null,
              h(ns.DialogTitle, null, 'A note'),
              h(ns.DialogDescription, null, 'Nothing to press here.'),
            ),
          ),
        ),
      ),
    ),
  );
}
// [name, the focused element, the element that must draw the ring, 'ring' (gap and band), 'field' (one flush 1px
// band on a border in the ring colour, no gap) or 'inset' (a 2px inner band)]
const WRAPPED = [
  ['InputGroup field', '.ef-input-group__control', '.ef-input-group', 'field'],
  ['InputGroup button', '.ef-input-group__button', '.ef-input-group__button', 'ring'],
  ['NumberInput field', '.ef-number__el', '.ef-number', 'field'],
  ['PromptSteps free text', '.ef-promptsteps__other', '.ef-promptsteps__opt--other', 'inset'],
  ['Questionnaire choice', '.ef-questionnaire__choice input', '.ef-questionnaire__choice', 'ring'],
  ['PromptComposer field', '.ef-composer__input', '.ef-composer', 'ring'],
  ['PromptComposer Send', '.ef-composer__send', '.ef-composer__send', 'ring'],
  ['RichComposer field', '.ef-richcomposer__input', '.ef-richcomposer', 'ring'],
  ['RichComposer Send', '.ef-richcomposer__send', '.ef-richcomposer__send', 'ring'],
  ['Chart surface', '.ef-chart .recharts-surface', '.ef-chart', 'ring'],
];

// The base outline sits on top of the shadow band. Count the element drawing
// them once, including a ring delegated to a parent, child or :has sibling.
function watchRings() {
  const radii = (cs) =>
    [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(
      parseFloat,
    );
  const before = new WeakMap();
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    // Bare text (e.g. a link) has no visible corners until the focus rule rounds it.
    const corners = radii(cs);
    const boxed = corners.some(Boolean) || parseFloat(cs.borderTopWidth) || !cs.backgroundColor.endsWith(', 0)');
    before.set(el, { corners: boxed && corners, shadow: cs.boxShadow, outline: cs.outline });
  }
  const sample = document.createElement('span');
  sample.style.cssText = 'color:Highlight;forced-color-adjust:none';
  document.body.append(sample);
  const highlight = getComputedStyle(sample).color;
  sample.remove();

  window.readRings = () => {
    const focus = document.activeElement;
    const nodes = new Set(focus.querySelectorAll('*'));
    for (let el = focus; el; el = el.parentElement) {
      nodes.add(el);
      if (el.parentElement) for (const sibling of el.parentElement.children) nodes.add(sibling);
    }
    const rings = [];
    for (const el of nodes) {
      const cs = getComputedStyle(el);
      const original = before.get(el);
      // Ignore permanent elevation and borders on nearby controls.
      const outline =
        cs.outline !== original?.outline &&
        cs.outlineStyle !== 'none' &&
        parseFloat(cs.outlineWidth) > 0 &&
        !cs.outlineColor.endsWith(', 0)');
      const shadow =
        cs.boxShadow !== original?.shadow &&
        (/0px 0px 0px (?:2|4)px/.test(cs.boxShadow) ||
          (cs.boxShadow.includes('0px 0px 0px 1px') && cs.boxShadow.startsWith(cs.borderTopColor)));
      if (!outline && !shadow) continue;
      rings.push({
        target: el.getAttribute('class') || el.tagName,
        highlight: outline && cs.outlineStyle === 'solid' && cs.outlineColor === highlight,
        changed: original?.corners && radii(cs).some((r, i) => Math.abs(r - original.corners[i]) > 1),
      });
    }
    return rings;
  };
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
  const ok = oklchToRgb(s);
  if (ok) return ok;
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
  color: s.match(/(?:rgba?|oklch)\([^)]*\)/)?.[0] ?? '',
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
  'button with box-shadow none',
  'button with its own shadow',
  'tab with a site shadow',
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

const browser = await chromium.launch(launchOptions());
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
    await page.evaluate(watchRings);
    const checkSingle = async (name) => {
      const rings = await page.evaluate(() => window.readRings());
      if (rings.length !== 1 || (mode.forced && !rings[0].highlight))
        failures.push(
          `${mode.name}: ${name} expected one ${mode.forced ? 'Highlight outline' : 'ring'}, got ${JSON.stringify(rings)}`,
        );
      for (const ring of rings)
        if (ring.changed)
          failures.push(`${mode.name}: ${name} changed the corner radius of ${ring.target} by more than 1px`);
    };
    const seen = [];
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press('Tab');
      // The ring fades in with the element's own transition; read it when that has finished.
      await page.evaluate(() =>
        Promise.all(document.activeElement.getAnimations().map((a) => a.finished.catch(() => {}))),
      );
      const f = await page.evaluate(readFocused);
      if (f.name === 'BODY' || seen.some((s) => s.name === f.name)) break;
      await checkSingle(f.name);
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
        // The element's own box-shadow replaced the base ring: the band-coloured outline is the ring then.
        const outlined = f.outlineStyle === 'solid' && f.outlineWidth === '2px' && rgba(f.outlineColor).a > 0;
        const outlineOnGround = outlined ? ratio(f.outlineColor, f.ground) : 0;
        if (!outlined || outlineOnGround < 3)
          failures.push(
            `${mode.name}: ${f.name} has no 2px gap and 2px ring and no ring outline (${f.shadows.join(' | ') || 'no box-shadow'}; outline ${f.outlineStyle} ${f.outlineWidth} ${f.outlineColor})`,
          );
        f.onGround = Number(outlineOnGround.toFixed(2));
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
    // The second page: fields whose ring is on their group or row, and a Dialog panel that takes the focus.
    await page.goto(`${ORIGIN}/`);
    await page.evaluate(() => {
      document.getElementById('plain').remove();
    });
    await page.evaluate(renderWrapped);
    await page.waitForFunction(() => document.querySelector('.ef-promptsteps__other'));
    await page.waitForSelector('.ef-chart .recharts-surface');
    await page.evaluate(watchRings);
    const ringOf = (sel) =>
      page.evaluate((s) => {
        const el = document.activeElement.closest(s) || document.querySelector(s);
        const cs = getComputedStyle(el);
        return {
          shadows: cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/).map((x) => x.trim()),
          borderColor: cs.borderTopColor,
          outlineStyle: getComputedStyle(document.activeElement).outlineStyle,
          outlineWidth: getComputedStyle(document.activeElement).outlineWidth,
          outlineColor: getComputedStyle(document.activeElement).outlineColor,
        };
      }, sel);
    const checkRing = (name, r, kind) => {
      checked += 1;
      if (r.outlineStyle === 'auto') failures.push(`${mode.name}: ${name} draws the browser ring`);
      if (mode.forced) {
        if (r.outlineStyle !== 'solid' || rgba(r.outlineColor).a === 0)
          failures.push(`${mode.name}: ${name} has no visible outline in forced colours`);
        return;
      }
      const ok =
        kind === 'inset'
          ? r.shadows.some((x) => /^inset\b|\binset$/.test(x) && /0px 0px 0px 2px/.test(x))
          : kind === 'field'
            ? r.shadows.length === 1 && part(r.shadows[0]).spread === 1 && r.borderColor === part(r.shadows[0]).color
            : r.shadows.some((x) => part(x).spread === 4) && r.shadows.some((x) => part(x).spread === 2);
      if (!ok)
        failures.push(
          `${mode.name}: ${name} shows no ${kind === 'inset' ? 'inset ring' : kind === 'field' ? 'single field line' : 'ring'} (${r.shadows.join(' | ') || 'no box-shadow'})`,
        );
    };
    for (const [name, focusSel, ringSel, kind] of WRAPPED) {
      let found = false;
      for (let i = 0; i < 30 && !found; i += 1) {
        await page.keyboard.press('Tab');
        found = await page.evaluate((s) => document.activeElement.matches(s), focusSel);
      }
      if (!found) {
        failures.push(`${mode.name}: ${name} was not reached by Tab`);
        continue;
      }
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
      await checkSingle(name);
      checkRing(name, await ringOf(ringSel), kind);
      // Send becomes a Tab stop only after the editor has content.
      if (focusSel === '.ef-richcomposer__input') await page.keyboard.type('Hello');
    }
    let atTrigger = false;
    for (let i = 0; i < 30 && !atTrigger; i += 1) {
      await page.keyboard.press('Tab');
      atTrigger = await page.evaluate(() => document.activeElement.id === 'dialog-open');
    }
    if (!atTrigger) failures.push(`${mode.name}: the Dialog trigger was not reached by Tab`);
    else {
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.activeElement?.classList.contains('ef-dialog__content'));
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
      await checkSingle('Dialog panel with no control');
      checkRing('Dialog panel with no control', await ringOf('.ef-dialog__content'), 'ring');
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
  `focus ring: ${checked} focus stops passed in a real browser (${EXPECTED.length} elements, ${WRAPPED.length} component controls, a Dialog panel; light, dark, more contrast light and dark, forced colours)`,
);
