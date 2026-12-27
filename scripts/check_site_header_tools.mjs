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
// The brand, at 320, 390, 430, 860 and 1440px, light and dark, with a product's mark as the live sites draw it: the mark's box and the
// ink box of the word lie inside the brand box, inside every ancestor that clips, and inside the viewport, and the element painted at
// each ink edge is the brand itself (nothing lies over it); the mark's glyph draws a shape inside its tile; the word reads in the case it was given; the word is 22px, weight 600, line height 22px, letter spacing -0.02em and 10px from the mark, as on the live Komando header, at every width.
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
// The mark of the Komando site's live header, and its tile as that site draws it: a 32px tile in its brand ink with a 22px glyph.
const MARK_PATH =
  'M9.48 13.63L26.48 28.63C27.45 29.48 28 30.71 28 32C28 33.29 27.45 34.52 26.48 35.37L9.48 50.37C7.61 52.02 4.77 51.84 3.13 49.98C1.48 48.11 1.66 45.27 3.52 43.63L16.7 32L3.52 20.37C1.66 18.73 1.48 15.89 3.13 14.02C4.77 12.16 7.61 11.98 9.48 13.63ZM26.48 13.63L43.48 28.63C44.45 29.48 45 30.71 45 32C45 33.29 44.45 34.52 43.48 35.37L26.48 50.37C24.61 52.02 21.77 51.84 20.13 49.98C18.48 48.11 18.66 45.27 20.52 43.63L33.7 32L20.52 20.37C18.66 18.73 18.48 15.89 20.13 14.02C21.77 12.16 24.61 11.98 26.48 13.63ZM43.48 13.63L60.48 28.63C61.45 29.48 62 30.71 62 32C62 33.29 61.45 34.52 60.48 35.37L43.48 50.37C41.61 52.02 38.77 51.84 37.13 49.98C35.48 48.11 35.66 45.27 37.52 43.63L50.7 32L37.52 20.37C35.66 18.73 35.48 15.89 37.13 14.02C38.77 12.16 41.61 11.98 43.48 13.63Z';
const markCss = `<style>.mark{display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;border-radius:8px;background:#2c1709;color:#fff}.mark svg{width:22px;height:22px}:root[data-theme="dark"] .mark{background:#f3efe7;color:#2c1709}</style>`;
const pages = {
  '/': () =>
    `<!doctype html><html lang="en"><head>${head}${markCss}${scripts}</head><body style="margin:0;background:var(--surface-page)"><div id="host"></div></body></html>`,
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

  // 3. The brand: no clipped or covered ink, at every width, light and dark.
  for (const width of [320, 390, 430, 860, 1440]) {
    for (const theme of ['light', 'dark']) {
      const where = `brand ${theme} ${width}px`;
      const { ctx, page } = await open(width, theme);
      await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
      await page.evaluate(
        ({ p, t, d }) => {
          document.documentElement.setAttribute('data-theme', t);
          const h = React.createElement;
          const mark = h(
            'span',
            { className: 'mark', 'aria-hidden': 'true' },
            h('svg', { viewBox: '0 0 64 64' }, h('path', { fill: 'currentColor', d })),
          );
          const brand = h(React.Fragment, null, mark, 'Komando');
          ReactDOM.createRoot(document.getElementById('host')).render(
            h(window.EfolusiDesignSystem_4ffc3d.SiteHeader, { ...p, brand, brandLabel: 'Komando home' }),
          );
        },
        { p: props('en', LINKS.en), t: theme, d: MARK_PATH },
      );
      await page.waitForSelector('.ef-site-header__brand .mark');
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      await page.evaluate(() => document.fonts.ready);
      const b = await page.evaluate(() => {
        const brand = document.querySelector('.ef-site-header__brand');
        const text = [...brand.childNodes].find((n) => n.nodeType === 3);
        const range = document.createRange();
        range.selectNodeContents(text);
        const r = range.getBoundingClientRect();
        const cs = getComputedStyle(brand);
        const ctx2 = document.createElement('canvas').getContext('2d');
        ctx2.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        // The canvas measures without CSS letter spacing unless told: give it the brand's, or a tracked word reads wider than it draws.
        ctx2.letterSpacing = cs.letterSpacing;
        const mt = ctx2.measureText(text.textContent);
        // The ink box of the word: the glyphs' own extent from the text's start, which can reach left of its layout box.
        const ink = {
          left: r.left - mt.actualBoundingBoxLeft,
          right: r.left + mt.actualBoundingBoxRight,
          top: r.top,
          bottom: r.bottom,
        };
        const mark = brand.querySelector('.mark').getBoundingClientRect();
        const boxes = [
          ['brand box', brand.getBoundingClientRect()],
          ['viewport', { left: 0, top: 0, right: innerWidth, bottom: innerHeight }],
        ];
        for (let el = brand.parentElement; el; el = el.parentElement) {
          const s = getComputedStyle(el);
          if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || s.clipPath !== 'none')
            boxes.push([el.className || el.tagName, el.getBoundingClientRect()]);
        }
        const inside = (a, c) =>
          a.left >= c.left - 0.5 && a.right <= c.right + 0.5 && a.top >= c.top - 0.5 && a.bottom <= c.bottom + 0.5;
        const out = [];
        for (const [name, c] of boxes) {
          if (!inside(ink, c))
            out.push(
              `the word's ink (${ink.left.toFixed(1)}..${ink.right.toFixed(1)}) passes the ${name} (${c.left.toFixed(1)}..${c.right.toFixed(1)})`,
            );
          if (!inside(mark, c))
            out.push(`the mark (${mark.left.toFixed(1)}..${mark.right.toFixed(1)}) passes the ${name}`);
        }
        // The brand keeps the live Komando header's numbers at every width (the approved look): 22px, weight 600, line height 22px,
        // letter spacing -0.02em, 10px from the mark.
        const gap = Math.round((r.left - mark.right) * 10) / 10;
        const look = {
          size: cs.fontSize,
          weight: cs.fontWeight,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          gap,
        };
        const want = { size: '22px', weight: '600', lineHeight: '22px', letterSpacing: '-0.44px', gap: 10 };
        for (const k of Object.keys(want)) {
          const ok = k === 'gap' ? Math.abs(look.gap - want.gap) <= 1 : look[k] === want[k];
          if (!ok) out.push(`the brand ${k} is ${look[k]}, expected ${want[k]} (the live header)`);
        }
        // The word keeps the case it is given: rendered text (innerText applies any text-transform) reads as written.
        if (brand.innerText.trim() !== 'Komando')
          out.push(`the brand reads "${brand.innerText.trim()}", expected "Komando"`);
        // The glyph inside the tile draws a shape: an empty or broken path leaves a blank tile.
        const glyph = brand.querySelector('.mark path').getBoundingClientRect();
        if (!(glyph.width > 8 && glyph.height > 8) || !inside(glyph, mark))
          out.push(
            `the mark's glyph is ${glyph.width.toFixed(1)} x ${glyph.height.toFixed(1)}px, expected a shape inside its tile`,
          );
        const midY = (ink.top + ink.bottom) / 2;
        for (const [x, y, what] of [
          [ink.left + 1, midY, "word's left ink edge"],
          [ink.right - 1, midY, "word's right ink edge"],
          [mark.left + 1, (mark.top + mark.bottom) / 2, "mark's left edge"],
        ]) {
          const hit = document.elementFromPoint(x, y);
          if (!hit || !brand.contains(hit))
            out.push(
              `at the ${what} (${x.toFixed(1)}, ${y.toFixed(1)}) the page paints ${hit ? hit.className || hit.tagName : 'nothing'}, not the brand`,
            );
        }
        return { out, inkLeft: ink.left, boxLeft: brand.getBoundingClientRect().left };
      });
      if (process.env.REPORT)
        console.log(`${where}: ink from ${b.inkLeft.toFixed(1)}, box from ${b.boxLeft.toFixed(1)}`);
      check(b.out.length === 0, `${where}: ${b.out.join('; ')}`);
      await ctx.close();
    }
  }

  // 4. In the phone menu at 320px, the language tooltip on keyboard focus stays inside the viewport.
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
