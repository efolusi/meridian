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
//   - in forced colours: a solid 2px outline in a colour that is not transparent (box-shadow is dropped there);
//   - exactly one ring: of the focused element, its descendants, three ancestors and their siblings, one element
//     turns on an outline or box-shadow with the focus (in forced colours: one outline, in Highlight), and that ring's
//     corner radius is the control's within 1px. A third page holds the parts whose wrapper rings the control too
//     (Questionnaire choice, PromptComposer field and Send, RichComposer field, the Chart surface).
// SHOTS also saves a picture per mode of each part on the third page.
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
            h(ns.InputGroupAddon, { align: 'inline-end' }, h(ns.InputGroupText, null, '12 results')),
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
  ['NumberInput field', '.ef-number__el', '.ef-number', 'field'],
  ['PromptSteps free text', '.ef-promptsteps__other', '.ef-promptsteps__opt--other', 'inset'],
];

// The third page: parts where a wrapper rings the control as well (a :has or :focus-within rule), so two rings could
// show at once. Chart gets a plain <svg class="recharts-surface" tabindex="0">, the stop Recharts' accessibility layer
// renders; with no window.Recharts, ChartContainer renders its child as it is.
function renderRings() {
  const ns = window.EfolusiDesignSystem_4ffc3d;
  const h = React.createElement;
  const box = (w, ...k) => h('div', { style: { width: w, marginBottom: 24 } }, ...k);
  ReactDOM.createRoot(document.getElementById('host')).render(
    h(
      'div',
      null,
      box(
        420,
        h(
          ns.Questionnaire,
          { items: [{ name: 'plan', choices: [{ value: 'team' }, { value: 'solo' }] }] },
          h(
            ns.QuestionnaireItem,
            { name: 'plan' },
            h(ns.QuestionnaireTitle, null, 'Which plan?'),
            h(
              ns.QuestionnaireChoices,
              null,
              h(ns.QuestionnaireChoice, { value: 'team', 'data-name': 'Questionnaire choice' }, 'Team'),
              h(ns.QuestionnaireChoice, { value: 'solo' }, 'Solo'),
            ),
          ),
        ),
      ),
      box(480, h(ns.PromptComposer, { defaultValue: 'Draft the note', onSend: () => {}, 'aria-label': 'Prompt' })),
      box(480, h(ns.RichComposer, { placeholder: 'Ask', onSubmit: () => {} })),
      box(
        320,
        h(
          ns.ChartContainer,
          { config: {} },
          h('svg', { className: 'recharts-surface', tabIndex: 0, width: 320, height: 180, role: 'application' }),
        ),
      ),
    ),
  );
}
// [name, the element that takes the focus]; each is reached by Tab and must show exactly one ring.
const RINGS = [
  ['Questionnaire choice', '.ef-questionnaire__choice input'],
  ['PromptComposer field', '.ef-composer__input'],
  ['PromptComposer Send', '.ef-composer__send'],
  ['RichComposer field', '.ef-richcomposer__input'],
  ['Chart surface', '.ef-chart .recharts-surface'],
];

// Counts the rings around the focused element. A ring is an outline or a box-shadow that the focus turns on: the
// element, its descendants, three ancestors and the siblings of each (a :has rule) are read focused and again with
// the focus taken away, and each one whose outline or box-shadow differs draws a ring. Then the focus goes back.
// For each ring it also reads the corner radius of the ring's element and of the control it rings (the element with a
// visible border or fill whose box matches the ring's within 2px), and the outline colour against Highlight.
async function ringsAround() {
  const el = document.activeElement;
  const set = new Set([el, ...el.querySelectorAll('*')]);
  for (let p = el, i = 0; p && i <= 3; p = p.parentElement, i += 1) {
    set.add(p);
    for (const s of p.parentElement?.children || []) set.add(s);
  }
  const list = [...set].filter((n) => n !== document.body && n !== document.documentElement);
  const read = () =>
    list.map((n) => {
      const cs = getComputedStyle(n);
      const outline =
        cs.outlineStyle !== 'none' &&
        cs.outlineStyle !== 'hidden' &&
        parseFloat(cs.outlineWidth) > 0 &&
        !/rgba\([^)]*,\s*0\)|transparent/.test(cs.outlineColor);
      return { outline, outlineColor: cs.outlineColor, shadow: cs.boxShadow };
    });
  const settle = async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  };
  await settle();
  const on = read();
  el.blur();
  await settle();
  const off = read();
  el.focus({ focusVisible: true });
  await settle();
  const probe = document.createElement('i');
  probe.style.color = 'Highlight';
  document.body.append(probe);
  const highlight = getComputedStyle(probe).color;
  probe.remove();
  const visibleBox = (n) => {
    const cs = getComputedStyle(n);
    return parseFloat(cs.borderTopWidth) > 0 || !/rgba\([^)]*,\s*0\)|transparent/.test(cs.backgroundColor);
  };
  const label = (n) =>
    n === el
      ? 'the focused element'
      : `${n.tagName.toLowerCase()}${n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).join('.') : ''}`;
  const rings = [];
  list.forEach((n, i) => {
    const outline = on[i].outline && !off[i].outline;
    const shadow = on[i].shadow !== off[i].shadow && on[i].shadow !== 'none';
    if (!outline && !shadow) return;
    const r = n.getBoundingClientRect();
    const control = [n, ...n.querySelectorAll('*')].find((c) => {
      const q = c.getBoundingClientRect();
      return (
        (c === n || c.contains(el)) &&
        visibleBox(c) &&
        Math.abs(q.x - r.x) <= 2 &&
        Math.abs(q.y - r.y) <= 2 &&
        Math.abs(q.width - r.width) <= 2 &&
        Math.abs(q.height - r.height) <= 2
      );
    });
    rings.push({
      on: label(n),
      outline,
      shadow,
      highlight: outline && on[i].outlineColor === highlight,
      radius: parseFloat(getComputedStyle(n).borderTopLeftRadius) || 0,
      controlRadius: control ? parseFloat(getComputedStyle(control).borderTopLeftRadius) || 0 : null,
      control: control ? label(control) : null,
    });
  });
  return rings;
}
// The one-ring rule: exactly one element rings the focus, and its corners follow the control's within 1px; in forced
// colours that ring is one outline in Highlight.
function oneRing(mode, name, rings) {
  const out = [];
  const where = rings.map(
    (r) => `${r.on} (${[r.outline && 'outline', r.shadow && 'box-shadow'].filter(Boolean).join(' and ')})`,
  );
  if (mode.forced) {
    const outlines = rings.filter((r) => r.outline);
    if (outlines.length !== 1 || !outlines[0].highlight)
      out.push(
        `${mode.name}: ${name} shows ${outlines.length} outlines, not exactly one in Highlight (${where.join('; ') || 'none'})`,
      );
  } else if (rings.length !== 1)
    out.push(`${mode.name}: ${name} shows ${rings.length} rings, not one (${where.join('; ') || 'none'})`);
  for (const r of rings)
    if (r.controlRadius != null && Math.abs(r.radius - r.controlRadius) > 1)
      out.push(
        `${mode.name}: ${name} ring on ${r.on} has a ${r.radius}px corner, the control ${r.control} has ${r.controlRadius}px`,
      );
  return out;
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
      failures.push(...oneRing(mode, f.name, await page.evaluate(ringsAround)));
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
      checkRing(name, await ringOf(ringSel), kind);
      failures.push(...oneRing(mode, name, await page.evaluate(ringsAround)));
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
      checkRing('Dialog panel with no control', await ringOf('.ef-dialog__content'), 'ring');
    }
    // The third page: parts whose wrapper also rings the control. Each must show exactly one ring.
    await page.goto(`${ORIGIN}/`);
    await page.evaluate(() => document.getElementById('plain').remove());
    await page.evaluate(renderRings);
    await page.waitForFunction(() => document.querySelector('.ef-chart .recharts-surface'));
    for (const [name, sel] of RINGS) {
      let found = false;
      for (let i = 0; i < 30 && !found; i += 1) {
        await page.keyboard.press('Tab');
        found = await page.evaluate((s) => document.activeElement.matches(s), sel);
      }
      checked += 1;
      if (!found) {
        failures.push(`${mode.name}: ${name} was not reached by Tab`);
        continue;
      }
      const rings = await page.evaluate(ringsAround);
      failures.push(...oneRing(mode, name, rings));
      if (process.env.SHOTS) {
        await mkdir(process.env.SHOTS, { recursive: true });
        const box = await page.evaluate((s) => {
          const r = (document.activeElement.closest(s) || document.activeElement).getBoundingClientRect();
          return { x: r.x, y: r.y + window.scrollY, width: r.width, height: r.height };
        }, '.ef-questionnaire__choice, .ef-composer, .ef-richcomposer, .ef-chart');
        await page.screenshot({
          path: path.join(process.env.SHOTS, `ring-${mode.name.replace(/ /g, '-')}-${name.replace(/ /g, '-')}.png`),
          fullPage: true,
          clip: {
            x: Math.max(0, box.x - 16),
            y: Math.max(0, box.y - 16),
            width: box.width + 32,
            height: box.height + 32,
          },
        });
      }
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
  `focus ring: ${checked} focus stops passed in a real browser (${EXPECTED.length} elements, ${WRAPPED.length} fields with the ring on their group or row, a Dialog panel, ${RINGS.length} parts whose wrapper also rings; exactly one ring each; light, dark, more contrast light and dark, forced colours)`,
);
