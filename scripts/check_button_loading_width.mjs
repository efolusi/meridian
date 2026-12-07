// Real Chromium: a Button that loads never changes its width, nor moves its neighbour.
// jsdom has no layout, so the unit tests cannot see a label that shifts when the spinner is added after the wait.
// For each case this renders a Button with a neighbour, turns `loading` on, and measures the button width and the neighbour's
// left edge before, while busy and before the spinner shows, while the spinner shows, right after loading ends (the spinner is
// still held), and once the spinner has gone. Every reading must equal the first one.
// Components come from _ds_bundle.js with React from node_modules, served by a route handler: no server, no network.
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';

const page0 = (dir) => `<!doctype html><html data-theme="light" dir="${dir}"><head><meta charset="utf-8">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;padding:24px;background:var(--surface-page)"><div id="host"></div></body></html>`;

const CASES = [
  { id: 'default', props: {}, label: 'Save changes' },
  { id: 'secondary', props: { variant: 'secondary' }, label: 'Export' },
  { id: 'ghost-sm', props: { variant: 'ghost', size: 'sm' }, label: 'Cancel' },
  { id: 'danger-lg', props: { variant: 'danger', size: 'lg' }, label: 'Delete project' },
  { id: 'link', props: { variant: 'link' }, label: 'Read more' },
  { id: 'icon-left', props: { iconLeft: 'download' }, label: 'Download' },
  { id: 'icon-right', props: { iconRight: 'arrow-right' }, label: 'Continue' },
  { id: 'bubble', props: { size: 'lg', iconBubble: 'arrow-right' }, label: 'Book a call' },
  { id: 'pill-xl', props: { size: 'xl', shape: 'pill', iconBubble: 'arrow-up-right' }, label: 'Start free' },
  { id: 'href', props: { href: '#x' }, label: 'Open the report' },
];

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

async function open(dir, reducedMotion) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, reducedMotion });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  await page.route(`${ORIGIN}/**`, async (route) => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    if (pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: page0(dir) });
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
  await page.evaluate((cases) => {
    const C = window.EfolusiDesignSystem_4ffc3d,
      h = React.createElement;
    let flag = false;
    const render = () =>
      ReactDOM.flushSync(() =>
        root.render(
          h(
            'div',
            { style: { display: 'grid', gap: 12, width: 'max-content' } },
            ...cases.map((c) =>
              h(
                'div',
                { key: c.id, style: { display: 'flex', alignItems: 'center', gap: 8 } },
                h(C.Button, { ...c.props, id: `b-${c.id}`, loading: flag }, c.label),
                h('span', { id: `n-${c.id}` }, 'next'),
              ),
            ),
          ),
        ),
      );
    const root = ReactDOM.createRoot(document.getElementById('host'));
    window.__setLoading = (v) => {
      flag = v;
      render();
    };
    render();
  }, CASES);
  return { ctx, page, problems };
}

const read = (page) =>
  page.evaluate(
    (cases) =>
      Object.fromEntries(
        cases.map((c) => {
          const b = document.getElementById(`b-${c.id}`).getBoundingClientRect();
          const n = document.getElementById(`n-${c.id}`).getBoundingClientRect();
          return [
            c.id,
            {
              width: b.width,
              height: b.height,
              neighbour: n.left,
              spinner: document.querySelectorAll(`#b-${c.id} .ef-btn__spin`).length,
            },
          ];
        }),
      ),
    CASES,
  );
const until = (page, fn, what) =>
  page.waitForFunction(fn, null, { timeout: 8000 }).catch(() => assert.fail(`timed out waiting for ${what}`));
const allSpin = () => [...document.querySelectorAll('[id^="b-"]')].every((el) => el.querySelector('.ef-btn__spin'));
const noSpin = () => [...document.querySelectorAll('[id^="b-"]')].every((el) => !el.querySelector('.ef-btn__spin'));

try {
  for (const dir of ['ltr', 'rtl']) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const where = `${dir} ${reducedMotion}`;
      const { ctx, page, problems } = await open(dir, reducedMotion);
      await page.evaluate(() => document.fonts.ready);
      const before = await read(page);
      await page.evaluate(() => window.__setLoading(true));
      const busy = await read(page);
      assert.ok(
        Object.values(busy).every((s) => s.spinner === 0),
        `${where}: the spinner waits for its delay, it is not there at the click`,
      );
      await until(page, allSpin, `${where}: the spinner`);
      const spinning = await read(page);
      await page.evaluate(() => window.__setLoading(false));
      const held = await read(page);
      assert.ok(
        Object.values(held).every((s) => s.spinner > 0),
        `${where}: the spinner is held after loading ends`,
      );
      await until(page, noSpin, `${where}: the spinner to go`);
      const after = await read(page);
      for (const [stage, got] of [
        ['busy', busy],
        ['spinning', spinning],
        ['held', held],
        ['after', after],
      ]) {
        for (const c of CASES) {
          const a = before[c.id],
            b = got[c.id];
          assert.ok(
            Math.abs(a.width - b.width) < 0.01,
            `${where} ${c.id} ${stage}: width ${a.width} became ${b.width}`,
          );
          assert.ok(
            Math.abs(a.height - b.height) < 0.01,
            `${where} ${c.id} ${stage}: height ${a.height} became ${b.height}`,
          );
          assert.ok(
            Math.abs(a.neighbour - b.neighbour) < 0.01,
            `${where} ${c.id} ${stage}: the neighbour moved from ${a.neighbour} to ${b.neighbour}`,
          );
          checked += 3;
        }
      }
      assert.deepEqual(problems, [], `${where}: no page errors`);
      await ctx.close();
    }
  }
  console.log(
    `button loading width: ${checked} checks passed in a real browser (width, height and neighbour of ${CASES.length} buttons before, busy, spinning, held and after; ltr and rtl, motion and reduced motion)`,
  );
} finally {
  await browser.close();
}
