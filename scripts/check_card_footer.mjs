// Real Chromium: the CardFooter keeps its buttons inside the card (MD220). jsdom has no layout, so the geometry is measured here.
//   - two buttons with long labels (Indonesian) in a 320px page wrap: every button stays inside the footer and the card, the page does
//     not scroll sideways, the whole label is inside its button (no clipping, no ellipsis), and the second button drops under the first;
//   - one button with a label wider than the footer wraps its own label (more than one line) inside the footer;
//   - at 560px and wider the buttons stay on one row; two short buttons never wrap, even at 320px;
//   - a short label looks as before: one line, and the same width and height as the same Button outside a Card, for every Button size.
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// Every failed case is collected and listed (so a red run shows all its numbers); the exit code is 1 when any failed.
// SHOTS=<dir> saves one PNG per case, named <PREFIX>-<scene>-<theme>-<width>.png (PREFIX defaults to "after").
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';
const PREFIX = process.env.PREFIX || 'after';

const page0 =
  () => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page)"><div id="host" style="padding:16px"></div></body></html>`;

const LONG = 'Saya sudah membaca dan menyetujui';
const SCENES = {
  'pair-long': { labels: [LONG, 'Batal'], wraps320: true },
  'pair-mid': { labels: ['Simpan semua perubahan', 'Batalkan perubahan'], wraps320: true },
  'single-long': { labels: [LONG], singleLong: true },
  'pair-short': { labels: ['Batal', 'Simpan'], wraps320: false },
};
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'];

// Runs in the page. `scene` is 'label' (one card with the scene's labels) or 'sizes' (one card per Button size with two short
// labels, and the same two Buttons on their own beside it, for the before-and-after comparison).
const render = ({ scene, labels, sizes }) => {
  const C = window.EfolusiDesignSystem_4ffc3d,
    h = React.createElement;
  const card = (key, texts, size) =>
    h(
      C.Card,
      { key, 'data-case': key },
      h(
        C.CardHeader,
        null,
        h(C.CardTitle, null, 'Ketentuan platform'),
        h(C.CardDescription, null, 'Baca dan setujui untuk melanjutkan.'),
      ),
      h(C.CardContent, null, 'Pembaruan berlaku mulai bulan depan.'),
      h(
        C.CardFooter,
        null,
        ...texts.map((t, i) => h(C.Button, { key: t, size, variant: i === 0 ? 'primary' : 'secondary' }, t)),
      ),
    );
  const rows =
    scene === 'sizes'
      ? sizes.flatMap((size) => [
          card(`card-${size}`, ['Batal', 'Simpan'], size),
          h(
            'div',
            { key: `free-${size}`, 'data-free': size, style: { display: 'flex', gap: 'var(--space-2)' } },
            h(C.Button, { size, variant: 'primary' }, 'Batal'),
            h(C.Button, { size, variant: 'secondary' }, 'Simpan'),
          ),
        ])
      : [card('card-label', labels, 'md')];
  ReactDOM.flushSync(() =>
    ReactDOM.createRoot(document.getElementById('host')).render(
      h('div', { style: { display: 'grid', gap: '12px' } }, rows),
    ),
  );
};

// Runs in the page. Everything the checks read about one card.
const measureCard = (key) => {
  const r = (el) => el.getBoundingClientRect();
  const card = document.querySelector(`[data-case="${key}"]`);
  const footer = card.querySelector('.ef-card__footer');
  const cr = r(card),
    fr = r(footer),
    fs = getComputedStyle(footer);
  const innerRight = fr.right - parseFloat(fs.borderRightWidth) - parseFloat(fs.paddingRight);
  const innerLeft = fr.left + parseFloat(fs.borderLeftWidth) + parseFloat(fs.paddingLeft);
  const buttons = [...footer.querySelectorAll('.ef-btn')].map((btn) => {
    const br = r(btn);
    const range = document.createRange();
    range.selectNodeContents(btn);
    const rects = [...range.getClientRects()].filter((x) => x.width > 0);
    const tops = [];
    for (const x of rects) if (!tops.some((t) => Math.abs(t - x.top) < 2)) tops.push(x.top);
    return {
      left: br.left,
      right: br.right,
      top: br.top,
      bottom: br.bottom,
      width: br.width,
      height: br.height,
      lines: tops.length,
      labelOut: rects.some(
        (x) => x.left < br.left - 0.5 || x.right > br.right + 0.5 || x.top < br.top - 0.5 || x.bottom > br.bottom + 0.5,
      ),
      clippedX: btn.scrollWidth - btn.clientWidth,
      clippedY: btn.scrollHeight - btn.clientHeight,
      ellipsis: getComputedStyle(btn).textOverflow === 'ellipsis',
    };
  });
  const rowTops = [];
  for (const b of buttons) if (!rowTops.some((t) => Math.abs(t - b.top) < 2 + b.height / 2)) rowTops.push(b.top);
  return {
    card: { left: cr.left, right: cr.right },
    footer: { left: fr.left, right: fr.right, innerLeft, innerRight, bottom: fr.bottom },
    cardBottom: cr.bottom,
    buttons,
    rows: rowTops.length,
    scrollX: document.documentElement.scrollWidth - innerWidth,
    vw: innerWidth,
  };
};

const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const browser = await chromium.launch(
  process.env.EXECUTABLE_PATH ? { executablePath: process.env.EXECUTABLE_PATH } : {},
);
let checked = 0;
const failures = [];
const check = (cond, msg) => {
  checked += 1;
  if (!cond) failures.push(msg);
};
if (SHOTS) await mkdir(SHOTS, { recursive: true });
try {
  const cases = [];
  for (const width of [1280, 560, 320])
    for (const theme of ['light', 'dark']) {
      for (const scene of Object.keys(SCENES)) cases.push({ width, theme, scene });
      if (width !== 560)
        for (const density of ['default', 'compact']) cases.push({ width, theme, scene: 'sizes', density });
    }

  for (const { width, theme, scene, density } of cases) {
    const where = `${scene}${density ? ` (${density} density)` : ''}, ${width}px ${theme}`;
    const ctx = await browser.newContext({
      viewport: { width, height: 760 },
      reducedMotion: 'reduce',
      colorScheme: theme === 'dark' ? 'light' : 'dark', // the device scheme is the opposite on purpose: only data-theme may decide
    });
    const page = await ctx.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    await page.route(`${ORIGIN}/**`, async (route) => {
      const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
      if (pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: page0() });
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
    await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
    await page.evaluate(({ fn, args }) => window.eval(`(${fn})`)(args), {
      fn: render.toString(),
      args: { scene: scene === 'sizes' ? 'sizes' : 'label', labels: SCENES[scene]?.labels, sizes: SIZES },
    });
    await page.evaluate(() => document.fonts.ready);
    // The page has no theme script of its own, so the case sets the attribute the theme contract reads, then proves it painted that theme.
    const dark = await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
      const [r, g, b] = getComputedStyle(document.querySelector('[data-slot=card]'))
        .backgroundColor.match(/[\d.]+/g)
        .map(Number);
      return (r + g + b) / 3 < 128;
    }, theme);
    assert.equal(dark, theme === 'dark', `${where}: the card is not painted in the ${theme} theme`);
    checked += 1;
    // Compact density is a token set on an ancestor (tokens/spacing.css): the size heights drop (sm 28px to 24px), so a padding that fits at 28px can push a short label past 24px.
    if (density === 'compact')
      await page.evaluate(() => document.documentElement.setAttribute('data-density', 'compact'));

    if (SHOTS) {
      await page.waitForTimeout(300); // the colour transition of a theme change has played
      await page.screenshot({
        path: path.join(SHOTS, `${PREFIX}-${scene}${density ? `-${density}` : ''}-${theme}-${width}.png`),
        fullPage: true,
      });
    }

    if (scene !== 'sizes') {
      const spec = SCENES[scene];
      const m = await page.evaluate(measureCard, 'card-label');
      const bx = (b) => `x=${b.left.toFixed(0)}..${b.right.toFixed(0)}`;
      // 1. Every button stays inside the footer's inner box and the card; the page does not widen.
      m.buttons.forEach((b, i) => {
        check(
          b.right <= m.footer.innerRight + 0.5,
          `${where}: button ${i + 1} runs to x=${b.right.toFixed(0)}, past the footer's inner edge x=${m.footer.innerRight.toFixed(0)} (card ends x=${m.card.right.toFixed(0)})`,
        );
        check(
          b.left >= m.footer.innerLeft - 0.5,
          `${where}: button ${i + 1} starts at x=${b.left.toFixed(0)}, before the footer's inner edge x=${m.footer.innerLeft.toFixed(0)}`,
        );
        // 2. The whole label is visible.
        check(b.clippedX <= 1, `${where}: button ${i + 1} label is clipped sideways by ${b.clippedX}px`);
        check(b.clippedY <= 1, `${where}: button ${i + 1} label is clipped vertically by ${b.clippedY}px`);
        check(!b.ellipsis, `${where}: button ${i + 1} label ends in an ellipsis`);
        check(!b.labelOut, `${where}: a line of button ${i + 1} label lies outside the button (${bx(b)})`);
        // 3. A button never sticks out of the card at the bottom either.
        check(
          b.bottom <= m.footer.bottom + 0.5,
          `${where}: button ${i + 1} ends at y=${b.bottom.toFixed(0)}, below the footer (y=${m.footer.bottom.toFixed(0)})`,
        );
      });
      check(m.scrollX === 0, `${where}: the page scrolls sideways by ${m.scrollX}px (viewport ${m.vw}px)`);
      check(m.footer.bottom <= m.cardBottom + 0.5, `${where}: the footer ends below the card`);
      // 4. Rows: one row wherever it fits, two where it does not fit.
      if (width >= 560 || spec.wraps320 === false) {
        check(m.rows === 1, `${where}: the buttons take ${m.rows} rows (expected 1)`);
      } else if (spec.wraps320) {
        check(m.rows === 2, `${where}: the buttons take ${m.rows} row(s) (expected 2)`);
        const [a, b] = m.buttons;
        check(
          b.top >= a.bottom - 0.5,
          `${where}: the second button (top y=${b.top.toFixed(0)}) is not under the first (bottom y=${a.bottom.toFixed(0)})`,
        );
      }
      // 5. A single label wider than the footer wraps its own text.
      if (spec.singleLong && width === 320)
        check(
          m.buttons[0].lines >= 2,
          `${where}: the long label stays on ${m.buttons[0].lines} line (button ${m.buttons[0].width.toFixed(0)}px wide)`,
        );
      // 6. A short label is one line wherever it fits.
      if (scene === 'pair-short')
        m.buttons.forEach((b, i) => check(b.lines === 1, `${where}: button ${i + 1} takes ${b.lines} lines`));
    } else {
      // 7. A short label looks as before: the same size as the same Button outside a Card.
      for (const size of SIZES) {
        const m = await page.evaluate(measureCard, `card-${size}`);
        const free = await page.evaluate((s) => {
          return [...document.querySelectorAll(`[data-free="${s}"] .ef-btn`)].map((b) => {
            const x = b.getBoundingClientRect();
            return { width: x.width, height: x.height };
          });
        }, size);
        m.buttons.forEach((b, i) => {
          check(
            Math.abs(b.width - free[i].width) <= 0.5,
            `${where}: size ${size}, button ${i + 1} is ${b.width}px wide in the footer, ${free[i].width}px outside it`,
          );
          check(
            Math.abs(b.height - free[i].height) <= 0.5,
            `${where}: size ${size}, button ${i + 1} is ${b.height}px high in the footer, ${free[i].height}px outside it`,
          );
          check(b.lines === 1, `${where}: size ${size}, button ${i + 1} wraps its short label`);
        });
        check(m.rows === 1, `${where}: size ${size}, two short buttons take ${m.rows} rows`);
        check(m.scrollX === 0, `${where}: size ${size} widens the page by ${m.scrollX}px`);
      }
    }
    check(problems.length === 0, `${where}: ${problems.join('; ')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`card footer: ${failures.length} of ${checked} checks FAILED in Chromium`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`card footer: ${checked} checks passed in Chromium`);
