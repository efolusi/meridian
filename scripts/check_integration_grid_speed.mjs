// Real Chromium: typing in the IntegrationGrid filter stays quick with 1000 items, and moves nothing on its own.
//   - the CPU is slowed six times (slower than the mid phone profile of Lighthouse, near the CI runner) and the page runs
//     the production build of React;
//   - a person types a word, a letter at a time, deletes it again, picks a group and goes back to All, all by keyboard;
//   - while they do, no task on the main thread runs longer than 50 ms on a quiet machine (the Long Tasks API; the limit
//     on a busy machine is below), and no layout shift happens without input just before it (the layout-shift entries
//     with hadRecentInput false add up to 0);
//   - the result is right: the word leaves only its matches, the group leaves only its items, and All shows everything again.
// It prints the longest task, the slowest input-to-paint (Event Timing) and the shift sum per size, so the release
// report has the numbers. Components come from _ds_bundle.js with React from node_modules, served by a route handler.
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser. SIZES=1000 by default
// (product pages list 30 to 100 items); SIZES=5000 measures the figure the component's prompt file gives for 5000;
// THROTTLE=<n> slows the CPU n times instead of six. CALIBRATE_ONLY=1 prints the calibration time and stops.
//
// Fair on a shared machine: the CI runner is a machine other work also runs on, so a fixed 50 ms would also measure the
// neighbours. Before each step the page runs one fixed piece of work (CALIBRATION, five times, the median kept) under
// the same throttling. On a quiet machine it takes CALIBRATION_QUIET_MS; when neighbours slow the machine down it takes
// longer, and the step's limit grows in the same proportion:
//   limit = 50 ms × max(1, calibration median before the step / CALIBRATION_QUIET_MS)
// so on a quiet machine the limit is exactly 50 ms. The calibration's own tasks are not counted.
//
// Best of ATTEMPTS (3 by default): a neighbour can still land in one step after its calibration (seen on a pull request
// that did not touch IntegrationGrid: 57 ms against 53 ms, green on rerun). So the timing part of a size passes when
// any of up to ATTEMPTS fresh runs keeps every task under its limit. A real regression is slow on every run, so it still
// fails. The result checks (counts, layout shift, page errors) fail on the first run, without retry.
// Self-test: SLOW_MS=<n> adds a handler on the filter that keeps the main thread busy n ms on every input, a known slow
// build. CI runs it with SLOW_MS=120 and expects this script to fail, so the retry can never hide a regression.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { launchOptions } from './chrome_launch.mjs';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SIZES = (process.env.SIZES || '1000').split(',').map(Number);
const THROTTLE = Number(process.env.THROTTLE || 6);
const ATTEMPTS = Math.max(1, Number(process.env.ATTEMPTS || 3));
const SLOW_MS = Number(process.env.SLOW_MS || 0);
const LONG_TASK_MS = 50;
// The calibration median on a quiet machine (load 5 to 9), CPU slowed six times, measured 2026-12-24: 17.2 to 18.7 ms.
const CALIBRATION_QUIET_MS = 17;

// Runs in the page: a fixed piece of work (numbers made, sorted and joined), timed. It touches no DOM.
const calibration = () => {
  const start = performance.now();
  const list = Array.from({ length: 20000 }, (_, i) => (i * 7919) % 10007);
  list.sort((a, b) => a - b);
  let text = '';
  for (let i = 0; i < 4000; i += 1) text += list[i].toString(36);
  const end = performance.now();
  return { start, end, length: text.length };
};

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
  window.__seen = { long: [], shift: [], event: [] };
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
  new PerformanceObserver((l) =>
    l.getEntries().forEach((e) => window.__seen.event.push({ start: e.startTime, duration: e.duration })),
  ).observe({
    type: 'event',
    durationThreshold: 16,
  });
};

// An item shows when neither it nor its group section is hidden.
const shownCount = () =>
  [...document.querySelectorAll('.ef-integrations__item:not([hidden])')].filter((li) => !li.closest('section[hidden]'))
    .length;

const browser = await chromium.launch(launchOptions());
const failures = [];
try {
  const measure = async (n) => {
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
    if (SLOW_MS)
      await page.evaluate((ms) => {
        document.querySelector('.ef-integrations__input').addEventListener('input', () => {
          const until = performance.now() + ms;
          while (performance.now() < until);
        });
      }, SLOW_MS);
    if (SLOW_MS) console.log(`  slow handler: ${SLOW_MS} ms on every input of the filter (self-test)`);
    await page.evaluate(observe);

    // Each step is calibrated, then noted with its time, so a long task can be named by the step it fell in and judged
    // against that step's limit. Each calibration run is its own task, so none is long on a quiet machine.
    const windows = [];
    const steps = [];
    const calibrate = async () => {
      const runs = [];
      for (let k = 0; k < 5; k += 1) {
        const run = await page.evaluate(calibration);
        windows.push(run);
        runs.push(run.end - run.start);
      }
      return runs.sort((a, b) => a - b)[2];
    };
    const step = async (name) => {
      const cal = await calibrate();
      const at = await page.evaluate(() => performance.now());
      steps.push({ name, at, cal, limit: LONG_TASK_MS * Math.max(1, cal / CALIBRATION_QUIET_MS) });
    };
    if (process.env.CALIBRATE_ONLY) {
      const meds = [];
      for (let k = 0; k < 6; k += 1) meds.push(await calibrate());
      console.log(`calibration medians, CPU / ${THROTTLE}: ${meds.map((m) => m.toFixed(1)).join(', ')} ms`);
      await context.close();
      return null;
    }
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
    // A task that falls inside a calibration run is the calibration's own, not the component's.
    const inCalibration = (t) => windows.some((w) => t.start < w.end && t.start + t.duration > w.start);
    const long = seen.long.filter((t) => !inCalibration(t));
    const stepOf = (t) => steps.filter((st) => st.at <= t.start).at(-1);
    const nameOf = (t) => stepOf(t)?.name ?? 'before the first step';
    const limitOf = (t) => stepOf(t)?.limit ?? LONG_TASK_MS;
    const over = long.filter((t) => t.duration > limitOf(t));
    const shift = seen.shift.filter((s) => !s.input).reduce((a, s) => a + s.value, 0);
    const slowest = Math.max(0, ...seen.event.map((e) => e.duration));
    // Per step: the calibration, the limit it gives, the longest task and the slowest input to paint.
    for (const st of steps) {
      const inStep = (list) => list.filter((t) => nameOf(t) === st.name).map((t) => t.duration);
      // The Long Tasks API reports only tasks over 50 ms, so a step without one says so.
      const task = Math.max(0, ...inStep(long));
      console.log(
        `  ${n} items, "${st.name}": calibration ${st.cal.toFixed(1)} ms, limit ${st.limit.toFixed(0)} ms, ` +
          `${task ? `longest task ${task.toFixed(0)} ms` : 'no task over 50 ms'}, ` +
          `slowest input to paint ${Math.max(0, ...inStep(seen.event)).toFixed(0)} ms`,
      );
    }
    console.log(
      `${n} items, CPU / ${THROTTLE}: ${over.length} tasks over their limit (longest task ${Math.max(0, ...long.map((t) => t.duration)).toFixed(0)} ms), ` +
        `slowest input to paint ${slowest.toFixed(0)} ms, layout shift without input ${shift.toFixed(4)}`,
    );
    const result = [];
    const check = (ok, text) => ok || result.push(`${n} items: ${text}`);
    check(shift === 0, `layout shift without input ${shift}`);
    check(afterWord === expectWord, `"replica" left ${afterWord} items, ${expectWord} expected`);
    check(afterClear === n, `an empty field shows ${afterClear} of ${n}`);
    check(afterGroup === Math.ceil((n - 1) / 8), `Caches shows ${afterGroup}, ${Math.ceil((n - 1) / 8)} expected`);
    check(afterAll === n, `All shows ${afterAll} of ${n}`);
    check(errors.length === 0, `page errors: ${errors.join('; ')}`);
    await context.close();
    const slow =
      over.length === 0
        ? null
        : `${n} items: ${over.length} tasks over their limit (${over.map((t) => `${t.duration.toFixed(0)} ms in "${nameOf(t)}", limit ${limitOf(t).toFixed(0)} ms`).join(', ')})`;
    return { result, slow };
  };
  for (const n of SIZES) {
    let slow = null;
    for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
      const run = await measure(n);
      if (!run) break;
      failures.push(...run.result);
      slow = run.slow;
      if (!slow || run.result.length) break;
      console.log(`  attempt ${attempt} of ${ATTEMPTS} over its limit: ${slow}`);
    }
    if (slow) failures.push(`${slow}, on every one of ${ATTEMPTS} attempts`);
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`FAIL\n${failures.map((f) => `  ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(
  'PASS: the IntegrationGrid filter stays under its limit per task (50 ms on a quiet machine) and moves nothing on its own',
);
