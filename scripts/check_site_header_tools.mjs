// Real Chromium: the header standard's boxes, tooltips and theme face. jsdom has no layout and no first paint, so they are measured here.
// At 1440 and 1280px, English and Indonesian, light and dark:
//   - the bar is 76px high at 1440;
//   - every tool box (language, theme, GitHub, the primary action) is 44px high within 1px; the theme and GitHub boxes are equal
//     within 1px; the gaps between the tools are equal within 1px;
//   - the tool edge (--border-control) reaches 3:1 against the page, and the tooltip text 4.5:1 against its ground;
//   - real Tab presses reach the language and GitHub buttons, and on each the tooltip shows (visible, opaque, inside the viewport);
//   - the theme face is right before any script runs: the server markup is put in the page and a parser-blocking script right after
//     it reads the computed display of both faces before React loads; and with script off the shown face is the same.
// In the phone menu at 320px the language tooltip on focus stays inside the viewport.
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// Every failed case is collected and listed; the exit code is 1 when any failed.
// REPORT=1 prints the measured numbers. Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { launchOptions } from './chrome_launch.mjs';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';

const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css">`;
const scripts = `<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom-server-legacy.browser.development.js"></script>
<script src="/_ds_bundle.js"></script>`;
const pages = {
  '/': () =>
    `<!doctype html><html lang="en"><head>${head}${scripts}</head><body style="margin:0;background:var(--surface-page)"><div id="host"></div></body></html>`,
};

const LINKS = {
  en: [
    ['Product', '#p'],
    ['Pricing', '#h'],
    ['Compare', '#c'],
    ['Docs', 'https://github.com/efolusi/x', 'GitHub'],
  ],
  id: [
    ['Produk', '#p'],
    ['Harga', '#h'],
    ['Perbandingan', '#c'],
    ['Dokumentasi', 'https://github.com/efolusi/x', 'GitHub'],
  ],
};
// Runs in the page: the props of the standard's header.
const props = (lang, links) => ({
  lang,
  brand: 'Komando',
  brandHref: '#',
  fold: 900,
  links: links.map(([label, href, offsite], i) => ({ label, href, offsite, current: i === 0 })),
  tools: {
    language: { code: lang === 'id' ? 'en' : 'id', href: '#lang' },
    github: 'https://github.com/efolusi/x',
    primary: { label: lang === 'id' ? 'Unduh' : 'Download', href: '#download' },
  },
});

const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const browser = await chromium.launch(launchOptions());
let checked = 0;
const failures = [];
const check = (cond, msg) => {
  checked += 1;
  if (!cond) failures.push(msg);
};
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;

async function open(width, theme, { javaScriptEnabled = true, extra = {} } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: 700 },
    javaScriptEnabled,
    colorScheme: theme === 'dark' ? 'light' : 'dark', // the device scheme is the opposite on purpose: only data-theme may decide
  });
  const page = await ctx.newPage();
  await page.route(`${ORIGIN}/**`, async (route) => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    if (extra[pathname]) return route.fulfill({ status: 200, contentType: 'text/html', body: extra[pathname] });
    if (pages[pathname]) return route.fulfill({ status: 200, contentType: 'text/html', body: pages[pathname]() });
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
  return { ctx, page };
}

// The server markup of the header, made in the page with React's own server renderer.
async function serverMarkup(lang) {
  const { ctx, page } = await open(1440, 'light');
  await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
  const html = await page.evaluate(
    ({ p }) =>
      ReactDOMServer.renderToStaticMarkup(React.createElement(window.EfolusiDesignSystem_4ffc3d.SiteHeader, p)),
    { p: props(lang, LINKS[lang]) },
  );
  await ctx.close();
  return html;
}

// Contrast of two computed colours (rgb or rgba over the page).
const contrast = () => {
  const parse = (c) =>
    c
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number);
  const lum = ([r, g, b]) =>
    [r, g, b]
      .map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  return (a, b) => {
    const [x, y] = [lum(parse(a)), lum(parse(b))].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
};

try {
  for (const lang of ['en', 'id']) {
    const markup = await serverMarkup(lang);
    for (const theme of ['light', 'dark']) {
      // 1. The face before any script: server markup, then a parser-blocking script that reads the faces before React loads.
      const probe = `<script>window.__faces=[...document.querySelectorAll('.ef-site-header__inner [data-theme-for]')].map(f=>[f.dataset.themeFor,getComputedStyle(f).display]);</script>`;
      const first = `<!doctype html><html lang="${lang}" data-theme="${theme}"><head>${head}<link rel="stylesheet" href="/registry/components.css"></head><body style="margin:0">${markup}${probe}${scripts}</body></html>`;
      {
        const { ctx, page } = await open(1440, theme, { extra: { '/first': first } });
        await page.goto(`${ORIGIN}/first`, { waitUntil: 'load' });
        const faces = await page.evaluate(() => window.__faces);
        const shown = faces.filter(([, d]) => d !== 'none').map(([t]) => t);
        check(
          shown.length === 1 && shown[0] === theme,
          `${lang} ${theme}: before any script the shown face is ${JSON.stringify(shown)}, expected ["${theme}"]`,
        );
        await ctx.close();
      }
      {
        const { ctx, page } = await open(1440, theme, { javaScriptEnabled: false, extra: { '/first': first } });
        await page.goto(`${ORIGIN}/first`, { waitUntil: 'load' });
        const shown = await page.$$eval('.ef-site-header__inner [data-theme-for]', (fs) =>
          fs.filter((f) => getComputedStyle(f).display !== 'none').map((f) => [f.dataset.themeFor, f.textContent]),
        );
        const want =
          theme === 'dark'
            ? { en: 'Switch to light theme', id: 'Ganti ke tema terang' }
            : { en: 'Switch to dark theme', id: 'Ganti ke tema gelap' };
        check(
          shown.length === 1 && shown[0][0] === theme && shown[0][1] === want[lang],
          `${lang} ${theme}: with script off the shown face is ${JSON.stringify(shown)}, expected [["${theme}","${want[lang]}"]]`,
        );
        await ctx.close();
      }

      // 2. Boxes, gaps, contrast and focus tooltips, on the live component.
      for (const width of [1440, 1280]) {
        const where = `${lang} ${theme} ${width}px`;
        const { ctx, page } = await open(width, theme);
        await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
        await page.evaluate(
          ({ p, t }) => {
            document.documentElement.setAttribute('data-theme', t);
            ReactDOM.createRoot(document.getElementById('host')).render(
              React.createElement(window.EfolusiDesignSystem_4ffc3d.SiteHeader, p),
            );
          },
          { p: props(lang, LINKS[lang]), t: theme },
        );
        await page.waitForSelector('.ef-site-header__inner .ef-header-tools');
        await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
        await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(
          ([src]) => {
            const ratio = new Function(`return (${src})()`)();
            const tools = [...document.querySelectorAll('.ef-site-header__inner > .ef-header-tools > *')];
            const boxes = tools.map((t) => t.getBoundingClientRect());
            const page = getComputedStyle(document.body).backgroundColor;
            const pageBg =
              page === 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.documentElement).backgroundColor : page;
            const bar = document.querySelector('.ef-site-header').getBoundingClientRect().height;
            const lang = document.querySelector('.ef-site-header__inner [data-slot="header-language"]');
            const tip = lang.querySelector('.ef-header-tools__tip');
            const tipStyle = getComputedStyle(tip);
            return {
              bar,
              kinds: tools.map((t) => t.className),
              heights: boxes.map((b) => b.height),
              widths: boxes.map((b) => b.width),
              gaps: boxes.slice(1).map((b, i) => b.left - boxes[i].right),
              edge: ratio(getComputedStyle(lang).borderTopColor, pageBg),
              primaryIcon: tools[3]?.querySelector('svg')?.getBoundingClientRect().width ?? 0,
              primaryPad: parseFloat(getComputedStyle(tools[3]).paddingInlineStart),
              tip: ratio(tipStyle.color, tipStyle.backgroundColor),
            };
          },
          [contrast.toString()],
        );
        // REPORT=1 prints the measured numbers of each case, for a release report.
        if (process.env.REPORT)
          console.log(
            `${where}: bar ${m.bar}, heights ${m.heights.join('/')}, widths ${m.widths.map(Math.round).join('/')}, gaps ${m.gaps.join('/')}, download icon ${m.primaryIcon} pad ${m.primaryPad}, edge ${m.edge.toFixed(2)}:1, tooltip ${m.tip.toFixed(2)}:1`,
          );
        if (width === 1440) check(near(m.bar, 76, 0.5), `${where}: the bar is ${m.bar}px high, expected 76`);
        check(
          m.heights.length === 4,
          `${where}: ${m.heights.length} tools in the bar, expected 4 (${m.kinds.join(' | ')})`,
        );
        m.heights.forEach((h, i) => check(near(h, 44), `${where}: tool ${i + 1} is ${h}px high, expected 44`));
        check(
          near(m.widths[1], m.widths[2]) && near(m.widths[1], 44),
          `${where}: theme ${m.widths[1]}px and GitHub ${m.widths[2]}px wide, expected 44 and equal`,
        );
        check(
          m.gaps.every((g) => near(g, m.gaps[0])),
          `${where}: tool gaps ${m.gaps.join(', ')}px, expected equal`,
        );
        check(near(m.primaryIcon, 20), `${where}: the Download icon is ${m.primaryIcon}px, expected 20`);
        check(
          m.primaryPad >= 16 && m.primaryPad <= 18,
          `${where}: the Download side padding is ${m.primaryPad}px, expected 16 to 18`,
        );
        check(m.edge >= 3, `${where}: the tool edge is ${m.edge.toFixed(2)}:1 against the page, expected 3:1`);
        check(m.tip >= 4.5, `${where}: the tooltip text is ${m.tip.toFixed(2)}:1 against its ground, expected 4.5:1`);

        // Real Tab presses from the top of the page until the language button, then on to GitHub.
        const tabTo = async (selector, max = 20) => {
          for (let i = 0; i < max; i += 1) {
            await page.keyboard.press('Tab');
            if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return true;
          }
          return false;
        };
        for (const [name, selector, text] of [
          [
            'language',
            '.ef-site-header__inner [data-slot="header-language"]',
            lang === 'id' ? 'English' : 'Bahasa Indonesia',
          ],
          ['GitHub', '.ef-site-header__inner .ef-header-tools__github', 'GitHub'],
        ]) {
          const reached = await tabTo(selector);
          check(reached, `${where}: Tab never reached the ${name} button`);
          if (!reached) continue;
          const t = await page.evaluate(() => {
            const tip = document.activeElement.querySelector('.ef-header-tools__tip');
            const st = getComputedStyle(tip);
            const r = tip.getBoundingClientRect();
            return {
              text: tip.textContent,
              visibility: st.visibility,
              opacity: st.opacity,
              left: r.left,
              right: r.right,
              vw: innerWidth,
            };
          });
          check(
            t.text === text && t.visibility === 'visible' && t.opacity === '1' && t.left >= 0 && t.right <= t.vw,
            `${where}: on keyboard focus the ${name} tooltip is ${JSON.stringify(t)}, expected "${text}" visible, opaque, inside the viewport`,
          );
        }
        await ctx.close();
      }
    }
  }

  // 3. In the phone menu at 320px, the language tooltip on keyboard focus stays inside the viewport.
  {
    const { ctx, page } = await open(320, 'light');
    await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
    await page.evaluate(
      ({ p }) =>
        ReactDOM.createRoot(document.getElementById('host')).render(
          React.createElement(window.EfolusiDesignSystem_4ffc3d.SiteHeader, p),
        ),
      {
        p: props('en', LINKS.en),
      },
    );
    await page.waitForSelector('.ef-site-header__menu');
    await page.focus('.ef-site-header__menu');
    await page.keyboard.press('Enter');
    let found = false;
    for (let i = 0; i < 12 && !found; i += 1) {
      await page.keyboard.press('Tab');
      found = await page.evaluate(() =>
        document.activeElement?.matches('.ef-site-header__panel [data-slot="header-language"]'),
      );
    }
    check(found, '320px menu: Tab never reached the language button in the panel');
    if (found) {
      const r = await page.evaluate(() => {
        const b = document.activeElement.querySelector('.ef-header-tools__tip').getBoundingClientRect();
        return { left: b.left, right: b.right, vw: innerWidth };
      });
      check(
        r.left >= 0 && r.right <= r.vw,
        `320px menu: the language tooltip runs from ${r.left} to ${r.right}, outside 0..${r.vw}`,
      );
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`site header tools: ${failures.length} of ${checked} checks FAILED in Chromium`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`site header tools: ${checked} checks passed in Chromium`);
