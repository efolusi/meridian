// Real Chromium: the header standard's boxes, tooltips and theme face. jsdom has no layout and no first paint, so they are measured here.
// At 1440 and 1280px, English and Indonesian, light and dark:
//   - the header is 76px high at 1440, its 1px bottom edge included;
//   - the current link, the three boxed tools and the filled primary have the --radius-md corner (16px);
//   - every tool box (language, theme, GitHub, the primary action) is 44px high within 1px; the theme and GitHub boxes are equal
//     within 1px; the gaps between the tools are equal within 1px;
//   - the tool edge (--border-control) reaches 3:1 against the page, and the tooltip text 4.5:1 against its ground;
//   - real Tab presses reach the language and GitHub buttons, and on each the tooltip shows (visible, opaque, inside the viewport);
//   - at 1440 Escape hides the language, theme and GitHub tooltips, on keyboard focus (focus stays) and on hover, and the next hover shows them again;
//   - the theme face is right before any script runs: the server markup is put in the page and a parser-blocking script right after
//     it reads the computed display of both faces before React loads; and with script off the shown face is the same.
// In the phone menu at 320px the language tooltip on focus stays inside the viewport.
// Each live site's fold (859 by default; 868, 872, 899, 911 and 1080 from site-header-folds/<N>.css, the file the site links): at N
// the menu button shows, at N + 1 the bar does. The menu icon's stroke is 2 by default and follows --ef-site-header-menu-stroke.
// The brand, at 320, 390, 430, 860 and 1440px, light and dark, with a product's mark as the live sites draw it: the mark's box and the
// ink box of the word lie inside the brand box, inside every ancestor that clips, and inside the viewport, and the element painted at
// each ink edge is the brand itself (nothing lies over it); the mark's glyph draws a shape inside its tile; the word reads in the case it was given; the word is 22px, weight 600, line height 22px, letter spacing -0.02em and 10px from the mark, as on the live Komando header, at every width; the brand starts where the live container puts it, and the header is 64px high below the fold and 76px above it, its edge included, as the header standard says.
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
// The mark of the live Komando header (komando.efolusi.com, read 2026-12-28): one 32px SVG, a tile and a chevron with their own fills.
const MARK_TILE = {
  fill: '#CD8F69',
  d: 'M15.36 0H48.64C57.12 0 64 6.88 64 15.36V48.64C64 57.12 57.12 64 48.64 64H15.36C6.88 64 0 57.12 0 48.64V15.36C0 6.88 6.88 0 15.36 0Z',
};
const MARK_GLYPH = {
  fill: '#1E1A14',
  d: 'M16.24 19.14L28.14 29.64C28.81 30.24 29.2 31.1 29.2 32C29.2 32.9 28.81 33.76 28.14 34.36L16.24 44.86C14.93 46.01 12.94 45.89 11.79 44.59C10.64 43.28 10.76 41.29 12.06 40.14L21.29 32L12.06 23.86C10.76 22.71 10.64 20.72 11.79 19.41C12.94 18.11 14.93 17.99 16.24 19.14ZM28.14 19.14L40.04 29.64C40.72 30.24 41.1 31.1 41.1 32C41.1 32.9 40.72 33.76 40.04 34.36L28.14 44.86C26.83 46.01 24.84 45.89 23.69 44.59C22.54 43.28 22.66 41.29 23.96 40.14L33.19 32L23.96 23.86C22.66 22.71 22.54 20.72 23.69 19.41C24.84 18.11 26.83 17.99 28.14 19.14ZM40.04 19.14L51.94 29.64C52.62 30.24 53 31.1 53 32C53 32.9 52.62 33.76 51.94 34.36L40.04 44.86C38.73 46.01 36.74 45.89 35.59 44.59C34.44 43.28 34.56 41.29 35.86 40.14L45.09 32L35.86 23.86C34.56 22.71 34.44 20.72 35.59 19.41C36.74 18.11 38.73 17.99 40.04 19.14Z',
};
const markCss = `<style>.mark{display:inline-flex;flex:none;width:32px;height:32px}.mark svg{width:32px;height:32px}</style>`;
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
  fold: 899,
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
              // The corners the header standard names (section Boxes): the current link, the three boxed tools and the filled primary.
              current: getComputedStyle(document.querySelector('.ef-site-header__nav [aria-current="page"]'))
                .borderTopLeftRadius,
              corners: tools.map((t) => getComputedStyle(t).borderTopLeftRadius),
            };
          },
          [contrast.toString()],
        );
        // REPORT=1 prints the measured numbers of each case, for a release report.
        if (process.env.REPORT)
          console.log(
            `${where}: bar ${m.bar}, heights ${m.heights.join('/')}, widths ${m.widths.map(Math.round).join('/')}, gaps ${m.gaps.join('/')}, download icon ${m.primaryIcon} pad ${m.primaryPad}, edge ${m.edge.toFixed(2)}:1, tooltip ${m.tip.toFixed(2)}:1`,
          );
        if (width === 1440)
          check(
            near(m.bar, 76, 0.5),
            `${where}: the header is ${m.bar}px high, expected 76 (the header standard's bar, its 1px edge included)`,
          );
        // The skip link, when focused, covers nothing of the bar: it lies below the header.
        await page.keyboard.press('Tab');
        const skip = await page.evaluate(() => {
          const a = document.activeElement;
          const r = a.getBoundingClientRect();
          return {
            skip: a.classList.contains('ef-skip'),
            top: r.top,
            bottom: document.querySelector('.ef-site-header').getBoundingClientRect().bottom,
          };
        });
        check(skip.skip, `${where}: the first Tab did not reach the skip link`);
        check(
          skip.top >= skip.bottom,
          `${where}: the shown skip link starts at y=${skip.top}, over the header (its bottom is y=${skip.bottom})`,
        );
        check(m.current === '16px', `${where}: the current link's corner is ${m.current}, expected 16px (--radius-md)`);
        m.corners.forEach((c, i) =>
          check(c === '16px', `${where}: tool ${i + 1} (${m.kinds[i]}) has a ${c} corner, expected 16px (--radius-md)`),
        );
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
        // Escape hides each shown tooltip without moving focus, by keyboard focus and by hover (WCAG 1.4.13).
        if (width === 1440) {
          const shown = (sel, tipSel) =>
            page.evaluate(
              ([s, t]) => {
                // The theme button draws one face per theme; the tooltip of the shown face counts.
                return [...document.querySelector(s).querySelectorAll(t)].some((tip) => {
                  const st = getComputedStyle(tip);
                  const r = tip.getBoundingClientRect();
                  return st.display !== 'none' && st.visibility === 'visible' && r.width > 1 && r.height > 1;
                });
              },
              [sel, tipSel],
            );
          for (const [name, selector, tipSel] of [
            ['language', '.ef-site-header__inner [data-slot="header-language"]', '.ef-header-tools__tip'],
            ['theme', '.ef-site-header__inner [data-slot="theme-toggle"]', '.ef-theme-toggle__tip'],
            ['GitHub', '.ef-site-header__inner .ef-header-tools__github', '.ef-header-tools__tip'],
          ]) {
            await page.mouse.move(0, 400);
            await page.focus('body');
            await tabTo(selector, 30);
            const before = await shown(selector, tipSel);
            await page.keyboard.press('Escape');
            const after = await shown(selector, tipSel);
            const kept = await page.evaluate((s) => document.activeElement?.matches(s), selector);
            check(
              before && !after && kept,
              `${where}: the ${name} tooltip on focus: shown ${before}, after Escape shown ${after}, focus kept ${kept}; expected shown, then hidden with focus kept`,
            );
            await page.evaluate(() => document.activeElement?.blur());
            await page.hover(selector);
            const hBefore = await shown(selector, tipSel);
            await page.keyboard.press('Escape');
            const hAfter = await shown(selector, tipSel);
            check(
              hBefore && !hAfter,
              `${where}: the ${name} tooltip on hover: shown ${hBefore}, after Escape shown ${hAfter}; expected shown, then hidden`,
            );
            await page.mouse.move(0, 400);
            const again = await (async () => {
              await page.hover(selector);
              return shown(selector, tipSel);
            })();
            check(again, `${where}: the ${name} tooltip does not show again on the next hover after Escape`);
            await page.mouse.move(0, 400);
          }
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
        ({ p, t, tile, glyph }) => {
          document.documentElement.setAttribute('data-theme', t);
          const h = React.createElement;
          const mark = h(
            'span',
            { className: 'mark', 'aria-hidden': 'true' },
            h('svg', { viewBox: '0 0 64 64' }, h('path', tile), h('path', { ...glyph, 'data-glyph': '' })),
          );
          const brand = h(React.Fragment, null, mark, 'Komando');
          ReactDOM.createRoot(document.getElementById('host')).render(
            h(window.EfolusiDesignSystem_4ffc3d.SiteHeader, { ...p, brand, brandLabel: 'Komando home' }),
          );
        },
        { p: props('en', LINKS.en), t: theme, tile: MARK_TILE, glyph: MARK_GLYPH },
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
        // A browser puts letter spacing after the last letter too, so a tight brand's box ends that much before its ink. The brand
        // box clips nothing; the boxes that do clip are added below as they are.
        const own = brand.getBoundingClientRect();
        const tail = Math.max(0, -(parseFloat(cs.letterSpacing) || 0));
        const boxes = [
          ['brand box', { left: own.left, top: own.top, right: own.right + tail, bottom: own.bottom }],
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
        // The brand keeps one look at every width: 22px, weight 600, line height 22px,
        // letter spacing --tracking-display (-0.025em), 10px from the mark.
        const gap = Math.round((r.left - mark.right) * 10) / 10;
        const look = {
          size: cs.fontSize,
          weight: cs.fontWeight,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          gap,
        };
        const want = { size: '22px', weight: '600', lineHeight: '22px', letterSpacing: '-0.55px', gap: 10 };
        for (const k of Object.keys(want)) {
          const ok = k === 'gap' ? Math.abs(look.gap - want.gap) <= 1 : look[k] === want[k];
          if (!ok) out.push(`the brand ${k} is ${look[k]}, expected ${want[k]}`);
        }
        // The word keeps the case it is given: rendered text (innerText applies any text-transform) reads as written.
        if (brand.innerText.trim() !== 'Komando')
          out.push(`the brand reads "${brand.innerText.trim()}", expected "Komando"`);
        // The chevron inside the tile draws a shape: an empty or broken path leaves a blank tile.
        const glyph = brand.querySelector('.mark [data-glyph]').getBoundingClientRect();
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
        // The bar keeps the live headers' container: the content is min(1200px, the viewport less 32px), centred, so the brand's
        // left edge is max(16, (width - 1200) / 2). The header is 64px below the fold and 76px above it, its 1px bottom edge
        // included (the header standard's bar height is the whole header).
        const header = document.querySelector('.ef-site-header');
        const below = getComputedStyle(document.querySelector('.ef-site-header__menu')).display !== 'none';
        const wantLeft = Math.max(16, (innerWidth - 1200) / 2);
        const left = brand.getBoundingClientRect().left;
        if (Math.abs(left - wantLeft) > 1)
          out.push(`the brand starts at ${left}px, expected ${wantLeft} (the live container)`);
        const h = header.getBoundingClientRect().height;
        if (Math.abs(h - (below ? 64 : 76)) > 0.5)
          out.push(
            `the header is ${h}px high, expected ${below ? 64 : 76} (the edge included, ${below ? 'below' : 'above'} the fold)`,
          );
        return { out, inkLeft: ink.left, boxLeft: brand.getBoundingClientRect().left };
      });
      if (process.env.REPORT)
        console.log(`${where}: ink from ${b.inkLeft.toFixed(1)}, box from ${b.boxLeft.toFixed(1)}`);
      check(b.out.length === 0, `${where}: ${b.out.join('; ')}`);
      await ctx.close();
    }
  }

  // 4. Each live site's fold, one pixel each side, and the menu icon's stroke.
  // The switch widths read on the live sites on 2026-12-28 (English and Indonesian alike).
  const SITE_FOLDS = {
    859: 'Cops, Zoyya, Serv',
    868: 'Toolips',
    872: 'Cuwan',
    899: 'Komando',
    911: 'Kongkow',
    1080: 'Trady',
  };
  for (const [fold, sites] of Object.entries(SITE_FOLDS).map(([n, s]) => [Number(n), s])) {
    for (const width of [fold, fold + 1]) {
      const { ctx, page } = await open(width, 'light');
      await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
      if (fold !== 859) {
        await page.evaluate(
          (n) =>
            new Promise((done) => {
              const link = Object.assign(document.createElement('link'), {
                rel: 'stylesheet',
                href: `/site-header-folds/${n}.css`,
              });
              link.onload = link.onerror = done;
              document.head.append(link);
            }),
          fold,
        );
      }
      await page.evaluate(
        ({ p, n }) =>
          ReactDOM.createRoot(document.getElementById('host')).render(
            React.createElement(window.EfolusiDesignSystem_4ffc3d.SiteHeader, { ...p, fold: n }),
          ),
        { p: props('en', LINKS.en), n: fold },
      );
      await page.waitForSelector('.ef-site-header__menu', { state: 'attached' });
      const m = await page.evaluate(() => ({
        fold: document.querySelector('[data-slot="site-header"]').getAttribute('data-fold'),
        menu: getComputedStyle(document.querySelector('.ef-site-header__menu')).display !== 'none',
        nav: getComputedStyle(document.querySelector('.ef-site-header__nav')).display !== 'none',
        stroke: getComputedStyle(document.querySelector('.ef-site-header__menu [data-icon="menu"] svg *')).strokeWidth,
      }));
      const phone = width === fold;
      check(
        m.fold === String(fold),
        `fold ${fold} (${sites}) at ${width}px: the header carries data-fold="${m.fold}", expected "${fold}"`,
      );
      check(
        m.menu === phone && m.nav === !phone,
        `fold ${fold} (${sites}) at ${width}px: the menu button ${m.menu ? 'shows' : 'hides'} and the links ${m.nav ? 'show' : 'hide'}, expected the ${phone ? 'phone bar' : 'desktop bar'}`,
      );
      if (phone)
        check(
          m.stroke === '2px' || m.stroke === '2',
          `fold ${fold} at ${width}px: the menu icon's stroke is ${m.stroke}, expected 2 (the live headers)`,
        );
      await ctx.close();
    }
  }
  {
    const { ctx, page } = await open(390, 'light');
    await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
    await page.evaluate(
      ({ p }) => {
        document.documentElement.style.setProperty('--ef-site-header-menu-stroke', '1.5');
        ReactDOM.createRoot(document.getElementById('host')).render(
          React.createElement(window.EfolusiDesignSystem_4ffc3d.SiteHeader, p),
        );
      },
      { p: props('en', LINKS.en) },
    );
    await page.waitForSelector('.ef-site-header__menu');
    const stroke = await page.evaluate(
      () => getComputedStyle(document.querySelector('.ef-site-header__menu [data-icon="menu"] svg *')).strokeWidth,
    );
    check(
      stroke === '1.5px' || stroke === '1.5',
      `a site that sets --ef-site-header-menu-stroke: 1.5 (Toolips) draws the menu icon at ${stroke}, expected 1.5`,
    );
    await ctx.close();
  }

  // 5. In the phone menu at 320px, the language tooltip on keyboard focus stays inside the viewport.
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
