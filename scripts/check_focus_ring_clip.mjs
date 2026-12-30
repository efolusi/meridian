// Real Chromium: no focus ring is cut off. A ring is painted outside the element's box (a box-shadow spread, or an outline
// width plus its offset), and an ancestor with overflow other than visible clips whatever lies outside its padding box.
// `overflow-x:auto` alone is enough: overflow-y then computes to auto too, so a nav as tall as its 21px links cut the top
// and bottom of every link's ring while the left and right still showed.
// For every focusable element that is visible, this focuses it after a Tab (so :focus-visible applies), reads the ring's
// painted box from the computed box-shadow and outline, and checks it lies inside the padding box of every clipping
// ancestor, on each axis that ancestor clips. Cases, light and dark:
//   - the docs site pages (home, docs, components) at 1440px: the header nav, the sidebar, tabs, tables and every demo;
//   - the docs site at 390px with the phone menu open;
//   - SiteHeader from _ds_bundle.js at 1440px and at 390px with its phone menu open, and parts that sit in an overflow
//     container: Tabs in a narrow box, a scrolling row of chips (Badge links) and a Table with links in its cells.
// Pages come from the repo through a route handler, React and Babel from node_modules: no server, no network.
// Every failure is listed; the exit code is 1 when any failed. Optional argv[2] is an installed playwright entrypoint;
// EXECUTABLE_PATH picks the browser. SHOTS=<dir> saves a picture of the focused header link per case.
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { launchOptions } from './chrome_launch.mjs';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';
const VENDOR = {
  'https://unpkg.com/react@18.3.1/umd/react.production.min.js': 'node_modules/react/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js':
    'node_modules/react-dom/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone@7.29.0/babel.min.js': 'node_modules/@babel/standalone/babel.min.js',
};
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.jsx': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const partsPage = (
  theme,
) => `<!doctype html><html data-theme="${theme}" lang="en"><head><meta charset="utf-8"><title>clip</title>
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.production.min.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.production.min.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page);color:var(--text-primary)">
<div id="host"></div><script>
const ns = window.EfolusiDesignSystem_4ffc3d;
const h = React.createElement;
const links = [{ label: 'Docs', href: '#docs' }, { label: 'Pricing', href: '#pricing' }, { label: 'Blog', href: '#blog' }];
ReactDOM.createRoot(document.getElementById('host')).render(h(React.Fragment, null,
  h(ns.SiteHeader, { brand: 'Meridian', brandHref: '#', links }),
  h('main', { style: { padding: 24, display: 'grid', gap: 24 } },
    h('div', { style: { width: 260 } }, h(ns.Tabs, { defaultValue: 'a', items: [
      { value: 'a', label: 'Overview', content: 'One' }, { value: 'b', label: 'Install', content: 'Two' },
      { value: 'c', label: 'Theming', content: 'Three' }, { value: 'd', label: 'Changelog', content: 'Four' }] })),
    h('div', { 'data-name': 'chip scroller', style: { display: 'flex', gap: 8, overflowX: 'auto', width: 260 } },
      ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'].map((t) => h(ns.Badge, { key: t, asChild: true }, h('a', { href: '#' + t }, t)))),
    h(ns.CodeBlock, { lang: 'javascript', title: 'start.js' }, 'const a = 1;\\nconsole.log(a);'),
    h(ns.Table, { columns: [{ key: 'name', label: 'Name' }], rows: [{ id: 1, name: h('a', { href: '#row' }, 'Row link') }], rowKey: 'id' })
  )));
</script></body></html>`;

// Runs in the page: every visible focusable element, focused one by one, against every clipping ancestor.
const walk = () => {
  const px = (v) => parseFloat(v) || 0;
  const ringOut = (cs) => {
    let out = 0;
    for (const part of (cs.boxShadow === 'none' ? '' : cs.boxShadow).split(/,(?![^(]*\))/)) {
      if (!part.trim() || /inset/.test(part)) continue;
      const nums = part.replace(/rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)/g, '').match(/-?[\d.]+px/g) || [];
      // x, y, blur, spread: a ring is a zero-offset spread (a soft elevation shadow is not a ring and may be clipped).
      if (nums.length >= 4 && px(nums[0]) === 0 && px(nums[1]) === 0 && px(nums[2]) === 0)
        out = Math.max(out, px(nums[3]));
    }
    if (cs.outlineStyle !== 'none' && px(cs.outlineWidth) > 0)
      out = Math.max(out, px(cs.outlineWidth) + px(cs.outlineOffset));
    return out;
  };
  const name = (el) =>
    el.getAttribute('data-name') ||
    el.getAttribute('aria-label') ||
    (el.textContent || '').trim().slice(0, 40) ||
    el.tagName.toLowerCase() +
      (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '');
  const sel =
    'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  const bad = [];
  let checked = 0;
  for (const el of document.querySelectorAll(sel)) {
    const r0 = el.getBoundingClientRect();
    if (!r0.width || !r0.height || el.closest('[inert],[aria-hidden="true"]')) continue;
    const cs0 = getComputedStyle(el);
    if (cs0.visibility === 'hidden') continue;
    const closed = el.closest('details:not([open])');
    if (closed && el.parentElement !== closed) continue;
    el.focus({ preventScroll: false });
    if (document.activeElement !== el || !el.matches(':focus-visible')) continue;
    const out = ringOut(getComputedStyle(el));
    if (!out) continue;
    checked++;
    const r = el.getBoundingClientRect();
    const ring = {
      l: r.left - out,
      t: r.top - out,
      r: r.right + out,
      b: r.bottom + out,
    };
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const ps = getComputedStyle(p);
      const cx = ps.overflowX !== 'visible',
        cy = ps.overflowY !== 'visible';
      if (!cx && !cy) continue;
      const pr = p.getBoundingClientRect();
      const box = {
        l: pr.left + px(ps.borderLeftWidth),
        t: pr.top + px(ps.borderTopWidth),
        r: pr.right - px(ps.borderRightWidth),
        b: pr.bottom - px(ps.borderBottomWidth),
      };
      const cut = [];
      if (cx && ring.l < box.l - 0.5) cut.push(`left ${(box.l - ring.l).toFixed(1)}px`);
      if (cx && ring.r > box.r + 0.5) cut.push(`right ${(ring.r - box.r).toFixed(1)}px`);
      if (cy && ring.t < box.t - 0.5) cut.push(`top ${(box.t - ring.t).toFixed(1)}px`);
      if (cy && ring.b > box.b + 0.5) cut.push(`bottom ${(ring.b - box.b).toFixed(1)}px`);
      if (cut.length) {
        const pn =
          p.tagName.toLowerCase() +
          (p.className && typeof p.className === 'string' ? '.' + p.className.trim().split(/\s+/)[0] : '');
        bad.push(`"${name(el)}" ring cut ${cut.join(', ')} by ${pn} (overflow ${ps.overflowX}/${ps.overflowY})`);
        break;
      }
    }
  }
  return { checked, bad };
};

const serve = async (route) => {
  const url = route.request().url();
  if (VENDOR[url])
    return route.fulfill({
      status: 200,
      contentType: 'text/javascript',
      body: await readFile(path.join(root, VENDOR[url])),
    });
  if (!url.startsWith(`${ORIGIN}/`)) return route.abort();
  const file = path.join(root, decodeURIComponent(new URL(url).pathname));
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
};

const browser = await chromium.launch(launchOptions());
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const failures = [];
const cases = [];
for (const theme of ['light', 'dark']) {
  for (const width of [1440, 390]) {
    for (const p of ['DsSite', 'Docs', 'Components']) cases.push({ site: p, theme, width });
    cases.push({ parts: true, theme, width });
  }
}
try {
  for (const c of cases) {
    const where = `${c.parts ? 'parts page' : c.site}, ${c.width}px, ${c.theme}`;
    const ctx = await browser.newContext({
      viewport: { width: c.width, height: 900 },
      reducedMotion: 'reduce',
    });
    await ctx.addInitScript((t) => {
      try {
        localStorage.setItem('efolusi-theme', t);
      } catch {}
    }, c.theme);
    const page = await ctx.newPage();
    await page.route('**/*', async (route) =>
      c.parts && route.request().url() === `${ORIGIN}/parts.html`
        ? route.fulfill({
            status: 200,
            contentType: 'text/html',
            body: partsPage(c.theme),
          })
        : serve(route),
    );
    // A page that renders nothing fails here with the reason: its page errors and failed requests, not a bare timeout.
    const errors = [];
    page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
    page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
    page.on('response', (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()}: ${r.url()}`));
    await page.goto(c.parts ? `${ORIGIN}/parts.html` : `${ORIGIN}/site/${c.site}.dc.html`, { waitUntil: 'load' });
    const ready = c.parts ? '.ef-site-header' : 'header.site-top [data-slot="theme-toggle"]';
    try {
      await page.waitForSelector(ready, { timeout: 30000 });
    } catch {
      failures.push(
        `${where}: the page rendered nothing (no ${ready} after 30 s)${errors.length ? ': ' + errors.join('; ') : ''}`,
      );
      console.log(`${where}: rendered nothing`);
      await ctx.close();
      continue;
    }
    await page.waitForTimeout(300);
    await page.keyboard.press('Tab');
    if (c.width < 860) {
      // Open the phone menu by the keyboard, the way a keyboard user does.
      const menu = c.parts ? '.ef-site-header__menu' : '.site-menu > summary';
      await page.focus(menu);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(200);
    }
    if (SHOTS) {
      const link = c.parts ? '.ef-site-header__link' : c.width < 860 ? '.site-menu__panel a' : '.site-nav a';
      if (await page.$(link)) {
        await page.focus(link);
        const shot = await page.$(c.parts ? '.ef-site-header' : 'header.site-top');
        await shot?.screenshot({
          path: path.join(SHOTS, `${c.parts ? 'siteheader' : c.site.toLowerCase()}-${c.width}-${c.theme}.png`),
        });
      }
    }
    const { checked, bad } = await page.evaluate(walk);
    if (!checked) failures.push(`${where}: no focused element drew a ring; the walk measured nothing`);
    for (const b of bad) failures.push(`${where}: ${b}`);
    console.log(`${where}: ${checked} rings, ${bad.length} cut`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`\n${failures.length} cut focus ring(s):\n` + [...new Set(failures)].join('\n'));
  process.exit(1);
}
console.log('every focus ring lies inside its clipping ancestors');
