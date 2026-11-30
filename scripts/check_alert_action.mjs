// Real Chromium: the Alert action keeps inside its card (MD218). jsdom has no layout, so the widths are measured here.
//   - a long action label (Indonesian "Saya sudah membaca dan menyetujui") in a 320px page wraps: the button stays inside the card,
//     the page does not scroll sideways, the whole label is inside the button (no clipping, no ellipsis), and it takes more than one line;
//   - the same holds with and without the status icon, light and dark;
//   - a short label looks as before: one line, and the same width and height as the same Button outside an Alert, for every Button size;
//   - at 560px and wider the action stays beside the text and never covers it.
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// SHOTS=<dir> also saves one PNG per case. Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';

const page0 =
  () => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page)"><div id="host" style="padding:16px"></div></body></html>`;

const LABEL = { long: 'Saya sudah membaca dan menyetujui', short: 'Add card' };
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'];

// Runs in the page. `scene` is 'label' (one alert with the long or the short label) or 'sizes' (one alert per Button size, each
// with the short label, and the same Button on its own beside it, for the before-and-after comparison).
const render = ({ lang, label, icon, scene, sizes, labels }) => {
  const C = window.EfolusiDesignSystem_4ffc3d,
    h = React.createElement;
  const t = {
    id: { title: 'Ketentuan platform diperbarui', body: 'Baca dan setujui ketentuan terbaru untuk melanjutkan.' },
  };
  const copy =
    lang === 'id' ? t.id : { title: 'Trial ends in 3 days', body: 'Add a card to keep your workspace running.' };
  const alertWith = (text, size, key) =>
    h(
      C.Alert,
      { key, 'data-case': key, variant: 'warning', ...(icon ? {} : { icon: false }) },
      h(C.AlertTitle, null, copy.title),
      h(C.AlertDescription, null, copy.body),
      h(C.AlertAction, null, h(C.Button, { size, variant: 'secondary' }, text)),
    );
  const rows =
    scene === 'sizes'
      ? sizes.flatMap((size) => [
          alertWith(labels.short, size, `alert-${size}`),
          h(
            'div',
            { key: `free-${size}`, 'data-free': size, style: { display: 'flex' } },
            h(C.Button, { size, variant: 'secondary' }, labels.short),
          ),
        ])
      : [alertWith(labels[label], 'md', 'alert-label')];
  ReactDOM.flushSync(() =>
    ReactDOM.createRoot(document.getElementById('host')).render(
      h('div', { style: { display: 'grid', gap: '12px' } }, rows),
    ),
  );
};

// Runs in the page. Everything the checks read about one alert.
const measureAlert = (key) => {
  const r = (el) => el.getBoundingClientRect();
  const alert = document.querySelector(`[data-case="${key}"]`);
  const action = alert.querySelector('.ef-alert__action');
  const btn = alert.querySelector('.ef-btn');
  const ar = r(alert),
    br = r(btn),
    cs = getComputedStyle(alert);
  const innerRight = ar.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
  const innerLeft = ar.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
  // The label's own line boxes, from a Range over its text.
  const range = document.createRange();
  range.selectNodeContents(btn);
  const rects = [...range.getClientRects()].filter((x) => x.width > 0);
  const tops = [];
  for (const x of rects) if (!tops.some((t) => Math.abs(t - x.top) < 2)) tops.push(x.top);
  const labelOut = rects.some(
    (x) => x.left < br.left - 0.5 || x.right > br.right + 0.5 || x.top < br.top - 0.5 || x.bottom > br.bottom + 0.5,
  );
  const btnStyle = getComputedStyle(btn);
  const title = alert.querySelector('.ef-alert__title');
  const tr = r(title);
  return {
    alert: { left: ar.left, right: ar.right, innerLeft, innerRight },
    btn: { left: br.left, right: br.right, top: br.top, bottom: br.bottom, width: br.width, height: br.height },
    action: { left: r(action).left, right: r(action).right },
    title: { right: tr.right, top: tr.top, bottom: tr.bottom },
    lines: tops.length,
    labelOut,
    clippedX: btn.scrollWidth - btn.clientWidth,
    clippedY: btn.scrollHeight - btn.clientHeight,
    textOverflow: btnStyle.textOverflow,
    overflow: btnStyle.overflow,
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
const ok = (n = 1) => {
  checked += n;
};
if (SHOTS) await mkdir(SHOTS, { recursive: true });
try {
  const cases = [];
  for (const width of [1280, 560, 320])
    for (const theme of ['light', 'dark'])
      for (const icon of [true, false]) {
        cases.push({ width, theme, icon, lang: 'id', label: 'long', scene: 'label' });
        cases.push({ width, theme, icon, lang: 'en', label: 'short', scene: 'label' });
      }
  for (const width of [1280, 320])
    for (const theme of ['light', 'dark'])
      for (const density of ['default', 'compact'])
        cases.push({ width, theme, icon: true, lang: 'en', label: 'short', scene: 'sizes', density });

  for (const { width, theme, icon, lang, label, scene, density } of cases) {
    const where = `${scene === 'sizes' ? `every size, ${density} density, ` : `${label} label, ${icon ? 'with' : 'without'} icon, `}${width}px ${theme} ${lang}`;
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
      args: { lang, label, icon, scene, sizes: SIZES, labels: LABEL },
    });
    await page.evaluate(() => document.fonts.ready);
    // The page has no theme script of its own, so the case sets the attribute the theme contract reads, then proves it painted that theme.
    const dark = await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
      const [r, g, b] = getComputedStyle(document.querySelector('[data-slot=alert]') ?? document.body)
        .backgroundColor.match(/[\d.]+/g)
        .map(Number);
      return (r + g + b) / 3 < 128;
    }, theme);
    assert.equal(dark, theme === 'dark', `${where}: the card is not painted in the ${theme} theme`);
    ok();
    // Compact density is a token set on an ancestor (tokens/spacing.css): the size heights drop (sm 28px to 24px), so a padding that fits at 28px can push a short label past 24px.
    if (density === 'compact')
      await page.evaluate(() => document.documentElement.setAttribute('data-density', 'compact'));

    if (SHOTS) {
      await page.waitForTimeout(300); // the colour transition of a theme change has played
      await page.screenshot({
        path: path.join(
          SHOTS,
          `after-${scene === 'sizes' ? `sizes-${density}` : `${label}-${icon ? 'icon' : 'noicon'}`}-${theme}-${lang}-${width}.png`,
        ),
        fullPage: true,
      });
    }

    if (scene === 'label') {
      const m = await page.evaluate(measureAlert, 'alert-label');
      // 1. The button stays inside the card, and the page does not widen.
      assert.ok(
        m.btn.right <= m.alert.innerRight + 0.5,
        `${where}: the action button runs to x=${m.btn.right.toFixed(0)}, past the card's inner edge x=${m.alert.innerRight.toFixed(0)} (card ends x=${m.alert.right.toFixed(0)})`,
      );
      assert.ok(
        m.btn.left >= m.alert.innerLeft - 0.5,
        `${where}: the action button starts at x=${m.btn.left.toFixed(0)}, before the card's inner edge x=${m.alert.innerLeft.toFixed(0)}`,
      );
      assert.equal(m.scrollX, 0, `${where}: the page scrolls sideways by ${m.scrollX}px (viewport ${m.vw}px)`);
      ok(3);
      // 2. The whole label is visible: nothing clipped, no ellipsis, every text box inside the button.
      assert.ok(m.clippedX <= 1, `${where}: the label is clipped sideways by ${m.clippedX}px`);
      assert.ok(m.clippedY <= 1, `${where}: the label is clipped vertically by ${m.clippedY}px`);
      assert.notEqual(m.textOverflow, 'ellipsis', `${where}: the label ends in an ellipsis`);
      assert.equal(m.labelOut, false, `${where}: a line of the label lies outside the button`);
      ok(4);
      // 3. At 560px and wider the action sits beside the text and never covers it.
      if (width >= 560) {
        assert.ok(
          m.btn.left >= m.title.right - 0.5 || m.btn.bottom <= m.title.top || m.btn.top >= m.title.bottom,
          `${where}: the action (x=${m.btn.left.toFixed(0)}) covers the title (ends x=${m.title.right.toFixed(0)})`,
        );
        ok();
      }
      // 4. Lines: a short label is one line everywhere; the long one wraps where it does not fit the card.
      if (label === 'short') {
        assert.equal(m.lines, 1, `${where}: the short label takes ${m.lines} lines`);
        ok();
      } else if (width === 320) {
        assert.ok(
          m.lines >= 2,
          `${where}: the long label stays on ${m.lines} line (button ${m.btn.width.toFixed(0)}px wide)`,
        );
        ok();
      }
    } else {
      // 5. A short label looks as before: the same size as the same Button outside an Alert.
      for (const size of SIZES) {
        const m = await page.evaluate(measureAlert, `alert-${size}`);
        const free = await page.evaluate((s) => {
          const b = document.querySelector(`[data-free="${s}"] .ef-btn`).getBoundingClientRect();
          return { width: b.width, height: b.height };
        }, size);
        assert.ok(
          Math.abs(m.btn.width - free.width) <= 0.5,
          `${where}: size ${size} is ${m.btn.width}px wide in the Alert, ${free.width}px outside it`,
        );
        assert.ok(
          Math.abs(m.btn.height - free.height) <= 0.5,
          `${where}: size ${size} is ${m.btn.height}px high in the Alert, ${free.height}px outside it`,
        );
        assert.equal(m.lines, 1, `${where}: size ${size} wraps its short label`);
        assert.equal(m.scrollX, 0, `${where}: size ${size} widens the page by ${m.scrollX}px`);
        ok(4);
      }
    }
    assert.deepEqual(problems, [], `${where}: ${problems.join('; ')}`);
    ok();
    await ctx.close();
  }
  console.log(`alert action: ${checked} checks passed in Chromium`);
} finally {
  await browser.close();
}
