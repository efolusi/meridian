// Real Chromium: the docs site fits a 320px phone. jsdom has no layout, so the geometry is measured here.
//   - every page of the site (home, docs, components, the Button page, blocks, examples, charts, themes, colors), light and dark,
//     at 320px with a mouse and with a touch screen (44px controls), and at 1280px as the control: the page does not scroll
//     sideways (scrollWidth equals innerWidth) and no element sticks out of the screen on either side unless a scroll container
//     of its own holds it;
//   - every component page of the Components list at 320px (the Previous and Next row, the "Extends ..." note and the Source line),
//     light and dark, in the site's own fonts and again in a wide stack (Verdana and Courier New): a runner without the site's
//     fonts falls back to wider letters, and a page that fits by two pixels on one machine fails on the other;
//   - the home page at 320px, English and Indonesian: the header keeps its menu, search, language and theme buttons, and the two
//     hero buttons stack, one under the other, at one width;
//   - the home page at 1280px keeps its row: the header links are visible and the hero buttons share one row;
//   - the header menu, opened, stays on the screen at 320px, and at 400px and below it ends 12px inside the bar's right edge;
//   - with a touch screen the four header controls are 44px by 44px (and the page reports a coarse pointer, so the touch cases
//     cannot quietly measure the mouse sizes);
//   - the hero pair wraps (the row's own flex-wrap) when a long label leaves no room for both buttons in a row, at 480px;
//   - the width sweep: every page and six component pages through 37 widths from 321 to 1280px, light only: the page does
//     not scroll sideways at any of them;
//   - the Charts donut stays inside its card at 320px;
//   - the swatches of one row of the Colors page start at one height, also beside a swatch whose value wraps.
// The pages come from the repo through a route handler, React and Babel from their copies in site/vendor/ instead of unpkg: no server, no network.
// Every failed case is collected and listed (so a red run shows all its numbers); the exit code is 1 when any failed.
// WIDE_ALL=1 runs every case in the wide stack (a diagnostic).
// SHOTS=<dir> saves one PNG per case, named <PREFIX>-<page>-<theme>-<width>[-touch|-id].png (PREFIX defaults to "after").
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { launchOptions } from './chrome_launch.mjs';
import { VENDORED } from './vendor_scripts.mjs';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';
const PREFIX = process.env.PREFIX || 'after';

const PAGES = ['DsSite', 'Docs', 'Components', 'Blocks', 'Examples', 'Charts', 'Themes', 'Colors'];
// The sweep: every page of the site, and the component pages that carry the widest content (a wide table, a code block, charts,
// the sidebar, cards, the button page).
const SWEEP = [
  ...PAGES.map((name) => ({ name })),
  ...['Button', 'DonutChart', 'Table', 'Card', 'Sidebar', 'CodeBlock'].map((item) => ({ name: 'Components', item })),
];
const SWEEP_WIDTHS = [
  321, 360, 375, 390, 400, 401, 414, 430, 480, 540, 600, 640, 700, 760, 761, 800, 850, 899, 900, 901, 920, 940, 960,
  977, 978, 1000, 1024, 1079, 1080, 1081, 1100, 1152, 1200, 1220, 1221, 1279, 1280,
];
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.jsx': 'text/javascript',
};

// Runs in the page. Everything the checks read: the page width and every element that sticks out of the screen without a scroll
// container of its own around it (an element inside an `overflow-x` box that itself fits the screen scrolls inside it).
const measure = () => {
  const w = innerWidth;
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (r.right <= w + 0.5 && r.left >= -0.5) continue;
    // The panel of a closed <details> is laid out but not painted; the open menu is measured by its own check.
    const closed = el.closest('details:not([open])');
    if (closed && !el.closest('summary')) continue;
    let p = el.parentElement;
    let held = false;
    while (p && p !== document.body) {
      const pr = p.getBoundingClientRect();
      if (getComputedStyle(p).overflowX !== 'visible' && pr.right <= w + 0.5 && pr.left >= -0.5) {
        held = true;
        break;
      }
      p = p.parentElement;
    }
    if (held) continue;
    const name = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''}`;
    out.push(`${name} x=${Math.round(r.left)}..${Math.round(r.right)} "${(el.textContent || '').trim().slice(0, 24)}"`);
  }
  return { vw: w, sw: document.documentElement.scrollWidth, out };
};

// Runs in the page, on the home page: the header controls and the hero pair.
const measureHome = () => {
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      width: r.width,
      visible: r.width > 0 && getComputedStyle(el).display !== 'none',
    };
  };
  const one = (sel) => document.querySelector(sel);
  const hero = [...document.querySelectorAll('.hero-pad .ef-btn')].map(box);
  return {
    menu: one('.site-menu > summary') ? box(one('.site-menu > summary')) : null,
    search: one('.site-search') ? box(one('.site-search')) : null,
    lang: one('.site-top [data-slot="header-language"]') ? box(one('.site-top [data-slot="header-language"]')) : null,
    theme: one('.site-top [data-slot="theme-toggle"]') ? box(one('.site-top [data-slot="theme-toggle"]')) : null,
    nav: one('.site-nav') ? box(one('.site-nav')) : null,
    hero,
  };
};

// Runs in the page, on the Charts page: the donut and the card around it.
const measureDonut = () => {
  const d = document.querySelector('.ef-donut');
  const card = d.closest('section');
  const a = d.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  return { left: a.left, right: a.right, cardLeft: c.left, cardRight: c.right };
};

// Runs in the page, on the Colors page: per row of a swatch grid, how far apart the tops of the colour boxes are. The rows are told
// apart by the grid items themselves: a taller item (a value that wraps) stretches its neighbours, which share its top.
const measureSwatches = () => {
  const rows = new Map();
  for (const button of document.querySelectorAll('main section button')) {
    const key = `${[...document.querySelectorAll('main section')].indexOf(button.closest('section'))}:${Math.round(button.getBoundingClientRect().top)}`;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(button.firstElementChild.getBoundingClientRect().top);
  }
  return [...rows.values()].filter((row) => row.length > 1).map((tops) => Math.max(...tops) - Math.min(...tops));
};

const browser = await chromium.launch(launchOptions());
let checked = 0;
// What a page did while it loaded, kept so a wait that times out can say why (the 30 s wait stays as it is): its console errors and
// warnings, page errors, requests that failed or answered 4xx/5xx. On a timeout the run still fails; it first writes these, the
// state of the header and a screenshot to TIMEOUT_DIR (SHOTS, or a folder in the system temp dir).
const TIMEOUT_DIR = SHOTS || path.join(os.tmpdir(), 'meridian-check-site-320-timeouts');
const watch = (page) => {
  const log = { console: [], pageErrors: [], requests: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') log.console.push(`${m.type()}: ${m.text().slice(0, 300)}`);
  });
  page.on('pageerror', (e) => log.pageErrors.push(String(e.message).slice(0, 300)));
  page.on('requestfailed', (r) => log.requests.push(`failed ${r.url()} (${r.failure()?.errorText || 'no reason'})`));
  page.on('response', (r) => {
    if (r.status() >= 400) log.requests.push(`${r.status()} ${r.url()}`);
  });
  return log;
};
const waitOrReport = async (page, log, selector, where) => {
  try {
    await page.waitForSelector(selector, { timeout: 30000 });
  } catch (error) {
    await mkdir(TIMEOUT_DIR, { recursive: true });
    const name = where
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80);
    const shot = path.join(TIMEOUT_DIR, `${name}.png`);
    await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
    const state = await page
      .evaluate((sel) => {
        const el = document.querySelector(sel);
        const header = document.querySelector('header.site-top');
        return {
          found: Boolean(el),
          box: el ? JSON.stringify(el.getBoundingClientRect()) : null,
          display: el ? getComputedStyle(el).display : null,
          headerTools: Boolean(document.querySelector('header.site-top [data-slot="header-tools"]')),
          xImport: header
            ? [...header.querySelectorAll('x-import')]
                .map((x) => `${x.getAttribute('component')}:${x.children.length}`)
                .join(' ')
            : 'no header',
          theme: document.documentElement.getAttribute('data-theme'),
          readyState: document.readyState,
        };
      }, selector)
      .catch((e) => ({ evaluateFailed: String(e.message).slice(0, 200) }));
    const report = { where, selector, state, ...log, screenshot: shot };
    await writeFile(path.join(TIMEOUT_DIR, `${name}.json`), JSON.stringify(report, null, 2)).catch(() => {});
    console.error(`timeout at ${where}: waiting for ${selector}`);
    console.error(JSON.stringify(report, null, 2));
    throw error;
  }
};

const failures = [];
const check = (cond, msg) => {
  checked += 1;
  if (!cond) failures.push(msg);
};
if (SHOTS) await mkdir(SHOTS, { recursive: true });

// One browser context with the stored theme and language, the way a visitor has them. The device scheme is the opposite of the
// stored theme on purpose: only the stored theme may decide.
const openContext = async ({ width, theme, touch, lang }) => {
  const ctx = await browser.newContext({
    viewport: { width, height: 760 },
    reducedMotion: 'reduce',
    hasTouch: Boolean(touch),
    isMobile: Boolean(touch),
    colorScheme: theme === 'dark' ? 'light' : 'dark',
  });
  await ctx.addInitScript(
    ({ t, l }) => {
      try {
        localStorage.setItem('efolusi-theme', t);
        localStorage.setItem('efolusi-site-lang', l);
      } catch {}
    },
    { t: theme, l: lang || 'en' },
  );
  return ctx;
};

// The pages come from the repo, React and Babel from site/vendor/, and every other request is aborted.
const serve = async (route) => {
  const url = route.request().url();
  if (VENDORED.get(url))
    return route.fulfill({
      status: 200,
      contentType: 'text/javascript',
      body: await readFile(path.join(root, VENDORED.get(url))),
    });
  if (!url.startsWith(`${ORIGIN}/`)) return route.abort();
  const pathname = decodeURIComponent(new URL(url).pathname);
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
};

const cases = [];
for (const theme of ['light', 'dark']) {
  for (const page of PAGES) {
    cases.push({ page, theme, width: 1280 });
    cases.push({ page, theme, width: 320 });
    cases.push({ page, theme, width: 320, touch: true });
  }
  cases.push({ page: 'Components', item: 'Button', theme, width: 320 });
  cases.push({ page: 'Components', item: 'Button', theme, width: 320, touch: true });
  cases.push({ page: 'Components', item: 'Button', theme, width: 1280 });
  cases.push({ page: 'Components', item: '*', theme, width: 320 });
  cases.push({ page: 'Components', item: '*', theme, width: 320, wide: true });
  cases.push({ page: 'DsSite', theme, width: 320, lang: 'id' });
  cases.push({ page: 'DsSite', theme, width: 320, lang: 'id', touch: true });
  cases.push({ page: 'DsSite', theme, width: 480, longHero: true });
}

const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null; // a diagnostic filter on the case label, for example ONLY="DsSite, 320"
try {
  for (const { page: name, item, theme, width, touch, lang, longHero, wide: wideCase } of cases) {
    const wide = wideCase || Boolean(process.env.WIDE_ALL);
    const where = `${name}${item ? `/${item}` : ''}${lang ? ` (${lang})` : ''}${longHero ? ' (long hero label)' : ''}${wide ? ' (wide fonts)' : ''}, ${width}px ${touch ? 'touch' : 'mouse'}, ${theme}`;
    if (ONLY && !ONLY.test(where)) continue;
    const ctx = await openContext({ width, theme, touch, lang });
    const page = await ctx.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    const loadLog = watch(page);
    await page.route('**/*', serve);
    await page.goto(`${ORIGIN}/site/${name}.dc.html`, { waitUntil: 'load' });
    await waitOrReport(page, loadLog, 'header.site-top [data-slot="theme-toggle"]', where);
    await page.waitForSelector('main h1, main h2', { timeout: 30000 });
    if (wide)
      await page.evaluate(() => {
        // Inline custom properties beat the token files, so every font of the site turns wide at once.
        const st = document.documentElement.style;
        st.setProperty('--font-display', 'Verdana, "DejaVu Sans", sans-serif');
        st.setProperty('--font-sans', 'Verdana, "DejaVu Sans", sans-serif');
        st.setProperty('--font-mono', '"Courier New", "DejaVu Sans Mono", monospace');
      });
    if (item === '*') {
      // Every component page of the Components list, one after the other in the same page (the hash picks the item).
      const found = await page.evaluate(
        async ({ fn }) => {
          const measurePage = window.eval(`(${fn})`);
          const src = await (await fetch('./registry.js', { cache: 'no-store' })).text();
          const groups = JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(';')));
          const bad = [];
          let n = 0;
          for (const g of groups)
            for (const it of g.items) {
              location.hash = `${g.id}/${it.name}`;
              await new Promise((r) => setTimeout(r, 350));
              n += 1;
              const m = measurePage();
              if (m.out.length) bad.push(`${g.id}/${it.name}: ${m.out.slice(0, 2).join('; ')}`);
            }
          return { n, bad };
        },
        { fn: measure.toString() },
      );
      check(found.n >= 130, `${where}: only ${found.n} component pages were visited`);
      check(
        found.bad.length === 0,
        `${where}: ${found.bad.length} of ${found.n} component pages stick out of the screen: ${found.bad.slice(0, 4).join(' | ')}`,
      );
    } else if (item) {
      await page.evaluate(async (it) => {
        const src = await (await fetch('./registry.js', { cache: 'no-store' })).text();
        const groups = JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(';')));
        const g = groups.find((x) => x.items.some((i) => i.name === it));
        location.hash = `${g.id}/${it}`;
      }, item);
      await page.waitForSelector('.sc-host-x', { state: 'attached', timeout: 30000 });
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200); // the demos and the home frame have rendered
    if (longHero)
      // A label that fits one button but not both side by side: the pair has to wrap onto a second row.
      await page.evaluate(() => {
        const label = [...document.querySelectorAll('.hero-actions .ef-btn')][0];
        const walk = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
        let longest = null;
        for (let n = walk.nextNode(); n; n = walk.nextNode())
          if (!longest || n.data.length > longest.data.length) longest = n;
        longest.data = 'Saya sudah membaca dan menyetujui Meridian';
      });
    const painted = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    check(painted === theme, `${where}: the page painted the ${painted} theme, not ${theme}`);

    if (SHOTS)
      await page.screenshot({
        path: path.join(
          SHOTS,
          `${PREFIX}-${name}${item ? `-${item === '*' ? 'all' : item}` : ''}-${theme}-${width}${touch ? '-touch' : ''}${lang ? `-${lang}` : ''}${wide ? '-wide' : ''}.png`,
        ),
        fullPage: false,
      });

    const m = await page.evaluate(measure);
    check(
      m.sw === m.vw,
      `${where}: the page is ${m.sw}px wide in a ${m.vw}px screen (scrolls sideways by ${m.sw - m.vw}px)`,
    );
    check(
      m.out.length === 0,
      `${where}: ${m.out.length} element(s) stick out of the screen: ${m.out.slice(0, 6).join('; ')}`,
    );

    if (width < 1080 && !item) {
      // The header menu opened: its panel stays on the screen (it opens under the menu button and ends at the button's right edge).
      await page.click('.site-menu > summary');
      const o = await page.evaluate(() => {
        const r = document.querySelector('.site-menu__panel').getBoundingClientRect();
        return { left: r.left, right: r.right };
      });
      check(
        o.left >= -0.5 && o.right <= width + 0.5,
        `${where}: the open menu panel runs x=${o.left.toFixed(0)}..${o.right.toFixed(0)} in a ${width}px screen`,
      );
      if (width <= 400)
        check(
          Math.abs(o.right - (width - 12)) <= 0.5,
          `${where}: the open menu panel ends at x=${o.right.toFixed(0)}, not 12px inside the bar's right edge (x=${width - 12})`,
        );
      await page.click('.site-menu > summary');
    }
    if (name === 'Colors') {
      const rows = await page.evaluate(measureSwatches);
      check(rows.length > 0, `${where}: no row of two or more swatches was found`);
      const off = rows.filter((apart) => apart > 0.5);
      check(
        off.length === 0,
        `${where}: ${off.length} of ${rows.length} swatch rows do not start at one height (up to ${Math.max(0, ...off).toFixed(1)}px apart)`,
      );
    }
    if (name === 'DsSite') {
      const h = await page.evaluate(measureHome);
      const inside = (b) => b && b.left >= -0.5 && b.right <= width + 0.5;
      // The menu button shows below 1080px; above it the header links show instead.
      for (const k of width < 1080 ? ['menu', 'search', 'lang', 'theme'] : ['search', 'lang', 'theme'])
        check(
          h[k] && h[k].visible && inside(h[k]),
          `${where}: the header ${k} button is ${h[k] ? `at x=${h[k].left.toFixed(0)}..${h[k].right.toFixed(0)}` : 'missing'}, not on the screen`,
        );
      if (touch) {
        check(
          await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
          `${where}: the page does not report a coarse pointer, so the touch sizes below are not the touch rules`,
        );
        for (const k of width < 1080 ? ['menu', 'search', 'lang', 'theme'] : ['search', 'lang', 'theme'])
          check(
            h[k] && h[k].width >= 43.5 && h[k].bottom - h[k].top >= 43.5,
            `${where}: the header ${k} button is ${h[k] ? `${h[k].width.toFixed(0)}px by ${(h[k].bottom - h[k].top).toFixed(0)}px` : 'missing'}, not 44px by 44px`,
          );
      }
      check(h.hero.length === 2, `${where}: ${h.hero.length} hero buttons (expected 2)`);
      if (h.hero.length === 2) {
        const [a, b] = h.hero;
        check(
          inside(a) && inside(b),
          `${where}: a hero button is cut off (x=${a.left.toFixed(0)}..${a.right.toFixed(0)} and x=${b.left.toFixed(0)}..${b.right.toFixed(0)})`,
        );
        if (width === 320) {
          check(
            b.top >= a.bottom - 0.5,
            `${where}: the hero buttons share a row (tops y=${a.top.toFixed(0)} and y=${b.top.toFixed(0)}); they should stack`,
          );
          check(
            Math.abs(a.width - b.width) <= 0.5,
            `${where}: the stacked hero buttons are ${a.width.toFixed(0)}px and ${b.width.toFixed(0)}px wide, not one width`,
          );
        } else if (longHero) {
          check(
            b.top >= a.bottom - 0.5,
            `${where}: the hero buttons stay in one row (tops y=${a.top.toFixed(0)} and y=${b.top.toFixed(0)}, x=${a.left.toFixed(0)}..${b.right.toFixed(0)}); the second should wrap under the first`,
          );
        } else {
          check(
            Math.abs(a.top - b.top) <= 1,
            `${where}: the hero buttons left their row at ${width}px (tops y=${a.top.toFixed(0)} and y=${b.top.toFixed(0)})`,
          );
          check(h.nav && h.nav.visible, `${where}: the header links are not visible at ${width}px`);
        }
      }
    }
    if (name === 'Charts' && width === 320) {
      const d = await page.evaluate(measureDonut);
      check(
        d.left >= d.cardLeft - 0.5 && d.right <= d.cardRight + 0.5,
        `${where}: the donut runs x=${d.left.toFixed(0)}..${d.right.toFixed(0)} in a card at x=${d.cardLeft.toFixed(0)}..${d.cardRight.toFixed(0)}`,
      );
    }
    check(problems.length === 0, `${where}: ${problems.join('; ')}`);
    await ctx.close();
  }

  // The width sweep: one page load per page, then the window is resized through 37 widths, 321 to 1280, with the edges of
  // every breakpoint of site.css (400/401, 760/761, 900/901, 1080/1081) and the whole 901..977 band that scrolled on Charts.
  // Light only: dark changes colours, not the layout. Every width that scrolls sideways or has an element sticking out is listed.
  for (const { name, item } of SWEEP) {
    const where = `sweep ${name}${item ? `/${item}` : ''}`;
    if (ONLY && !ONLY.test(where)) continue;
    const ctx = await openContext({ width: 1280, theme: 'light' });
    const page = await ctx.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    const loadLog = watch(page);
    await page.route('**/*', serve);
    await page.goto(`${ORIGIN}/site/${name}.dc.html`, { waitUntil: 'load' });
    await waitOrReport(page, loadLog, 'header.site-top [data-slot="theme-toggle"]', where);
    await page.waitForSelector('main h1, main h2', { timeout: 30000 });
    if (item) {
      await page.evaluate(async (it) => {
        const src = await (await fetch('./registry.js', { cache: 'no-store' })).text();
        const groups = JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(';')));
        const g = groups.find((x) => x.items.some((i) => i.name === it));
        location.hash = `${g.id}/${it}`;
      }, item);
      await page.waitForSelector('.sc-host-x', { state: 'attached', timeout: 30000 });
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const bad = [];
    for (const w of SWEEP_WIDTHS) {
      await page.setViewportSize({ width: w, height: 760 });
      await page.waitForTimeout(80);
      const m = await page.evaluate(measure);
      if (m.sw !== m.vw || m.out.length)
        bad.push(`${w}px: page ${m.sw}px wide${m.out.length ? `, ${m.out.slice(0, 2).join('; ')}` : ''}`);
    }
    check(
      bad.length === 0,
      `${where}: scrolls sideways or sticks out at ${bad.length} of ${SWEEP_WIDTHS.length} widths: ${bad.join(' | ')}`,
    );
    check(problems.length === 0, `${where}: ${problems.join('; ')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`docs site at 320px: ${failures.length} of ${checked} checks FAILED in Chromium`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`docs site at 320px: ${checked} checks passed in Chromium`);
