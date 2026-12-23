// Real Chromium: typing in the IntegrationGrid filter stays quick with 1000 items, and moves nothing on its own.
//   - the CPU is slowed six times (slower than the mid phone profile of Lighthouse, near the CI runner) and the page runs
//     the production build of React;
//   - a person types a word, a letter at a time, deletes it again, picks a group and goes back to All, all by keyboard;
//   - while they do, no task on the main thread runs longer than 50 ms (the Long Tasks API), and no layout shift happens
//     without input just before it (the layout-shift entries with hadRecentInput false add up to 0);
//   - the result is right: the word leaves only its matches, the group leaves only its items, and All shows everything again.
// It prints the longest task, the slowest input-to-paint (Event Timing) and the shift sum per size, so the release
// report has the numbers. Components come from _ds_bundle.js with React from node_modules, served by a route handler.
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser. SIZES=1000 by default
// (product pages list 30 to 100 items); SIZES=5000 measures the figure the component's prompt file gives for 5000;
// THROTTLE=<n> slows the CPU n times instead of six.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SIZES = (process.env.SIZES || '1000').split(',').map(Number);
const THROTTLE = Number(process.env.THROTTLE || 6);
const LONG_TASK_MS = 50;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.production.min.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.production.min.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page)"><main id="host" style="padding:16px;max-width:1200px;margin:auto"></main></body></html>`;

// Runs in the page: n items in eight groups, every item with a note, one in ten Coming soon, marks from four glyph names.
const mount = (n) => {
  const C = window.EfolusiDesignSystem_4ffc3d;
  const groups = ['Databases', 'Caches', 'Queues', 'Storage', 'Clusters', 'Registries', 'Networks', 'Secrets'].map(
    (label, i) => ({ id: `g${i}`, label }),
  );
  const marks = ['database', 'server', 'cloud', 'network'];
  const words = ['postgres', 'redis', 'kafka', 'bucket', 'cluster', 'registry', 'tunnel', 'vault', 'stream', 'replica'];
  const items = Array.from({ length: n }, (_, i) => ({
    id: `i${i}`,
    name: `${words[i % words.length]} ${i}`,
    note: `Reads and writes ${words[(i * 7) % words.length]} data`,
    group: `g${i % groups.length}`,
    mark: marks[i % marks.length],
    state: i % 10 === 3 ? 'soon' : 'available',
  }));
  window.__seen = { long: [], shift: [], event: [], steps: [] };
  ReactDOM.flushSync(() =>
    ReactDOM.createRoot(document.getElementById('host')).render(
      React.createElement(C.IntegrationGrid, { label: 'Integrations', items, groups }),
    ),
  );
};

// Runs in the page once the first render has settled: from here every long task, shift and slow input counts.
const observe = () => {
  new PerformanceObserver((l) =>
    l.getEntries().forEach((e) => window.__seen.long.push({ start: e.startTime, duration: e.duration })),
  ).observe({
    type: 'longtask',
  });
  new PerformanceObserver((l) =>
    l.getEntries().forEach((e) => window.__seen.shift.push({ value: e.value, input: e.hadRecentInput })),
  ).observe({ type: 'layout-shift' });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__seen.event.push(e.duration))).observe({
    type: 'event',
    durationThreshold: 16,
  });
};

// An item shows when neither it nor its group section is hidden.
const shownCount = () =>
  [...document.querySelectorAll('.ef-integrations__item:not([hidden])')].filter((li) => !li.closest('section[hidden]'))
    .length;

const browser = await chromium.launch({ executablePath: process.env.EXECUTABLE_PATH || undefined });
const failures = [];
try {
  for (const n of SIZES) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await context.route(`${ORIGIN}/**`, async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
      const file = path.join(root, decodeURIComponent(url.pathname));
      if (!file.startsWith(root)) return route.fulfill({ status: 404 });
      const type = file.endsWith('.css') ? 'text/css' : file.endsWith('.svg') ? 'image/svg+xml' : 'text/javascript';
      return readFile(file).then(
        (body) => route.fulfill({ contentType: type, body }),
        () => route.fulfill({ status: 404 }),
      );
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${ORIGIN}/`);
    await page.evaluate(mount, n);
    await page.waitForFunction((k) => document.querySelectorAll('.ef-integrations__item').length === k, n);
    // Let the icons arrive and the page go quiet before the measured part starts.
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    // The field takes focus before the measuring starts, and every measured step is a key press: Playwright's click and
    // locator checks run their own scripts on the page's thread, which would show up as the long tasks being measured.
    await page.locator('.ef-integrations__input').focus();
    await page.evaluate(observe);

    // Each step is noted with its time, so a long task can be named by the step it fell in.
    const step = (name) => page.evaluate((s) => window.__seen.steps.push({ name: s, at: performance.now() }), name);
    await step('type a word');
    await page.keyboard.type('replica', { delay: 150 });
    await page.waitForTimeout(800);
    const afterWord = await page.evaluate(shownCount);
    // "replica" is the tenth word: in the name of every item i % 10 === 9, and in the note of every item (i * 7) % 10 === 9.
    const expectWord = Array.from({ length: n }, (_, i) => i).filter((i) => i % 10 === 9 || (i * 7) % 10 === 9).length;
    await step('delete it');
    for (let i = 0; i < 'replica'.length; i += 1) await page.keyboard.press('Backspace', { delay: 150 });
    await page.waitForTimeout(800);
    const afterClear = await page.evaluate(shownCount);
    // Tab reaches the group buttons on All; two right arrows choose Caches, the third button.
    await step('pick a group');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight', { delay: 150 });
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(800);
    const afterGroup = await page.evaluate(shownCount);
    await step('back to All');
    await page.keyboard.press('ArrowLeft', { delay: 150 });
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(1200);
    const afterAll = await page.evaluate(shownCount);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    const seen = await page.evaluate(() => window.__seen);
    const longest = Math.max(0, ...seen.long.map((t) => t.duration));
    const stepOf = (t) => seen.steps.filter((st) => st.at <= t.start).at(-1)?.name ?? 'before the first step';
    const shift = seen.shift.filter((s) => !s.input).reduce((a, s) => a + s.value, 0);
    const slowest = Math.max(0, ...seen.event);
    console.log(
      `${n} items, CPU / ${THROTTLE}: ${seen.long.length} long tasks (longest ${longest.toFixed(0)} ms), ` +
        `slowest input to paint ${slowest.toFixed(0)} ms, layout shift without input ${shift.toFixed(4)}`,
    );
    const check = (ok, text) => ok || failures.push(`${n} items: ${text}`);
    check(
      seen.long.length === 0,
      `${seen.long.length} tasks over ${LONG_TASK_MS} ms (${seen.long.map((t) => `${t.duration.toFixed(0)} ms in "${stepOf(t)}"`).join(', ')})`,
    );
    check(shift === 0, `layout shift without input ${shift}`);
    check(afterWord === expectWord, `"replica" left ${afterWord} items, ${expectWord} expected`);
    check(afterClear === n, `an empty field shows ${afterClear} of ${n}`);
    check(afterGroup === Math.ceil((n - 1) / 8), `Caches shows ${afterGroup}, ${Math.ceil((n - 1) / 8)} expected`);
    check(afterAll === n, `All shows ${afterAll} of ${n}`);
    check(errors.length === 0, `page errors: ${errors.join('; ')}`);
    await context.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`FAIL\n${failures.map((f) => `  ${f}`).join('\n')}`);
  process.exit(1);
}
console.log('PASS: the IntegrationGrid filter stays under 50 ms per task and moves nothing on its own');
