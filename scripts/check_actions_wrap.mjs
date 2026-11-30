// Real Chromium: the action buttons of Confirmation, ToolCall, Item, AlertDialog, Questionnaire and Hero stay inside their container
// when a label is long (MD221, MD224). jsdom has no layout, so the geometry is measured here. For every container, at 320, 560 and
// 1280px, in light and dark:
//   - every button stays inside the container's inner box, and the page does not scroll sideways;
//   - the whole label is inside its button (no clipping, no ellipsis, no line outside the box);
//   - a short label looks as before: one line, and the same width and height as the same button outside the container.
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// Every failed case is collected and listed (so a red run shows all its numbers); the exit code is 1 when any failed.
// SHOTS=<dir> saves one PNG per case, named <PREFIX>-<scene>-<theme>-<width>.png (PREFIX defaults to "after").
// ONLY=<scene>[,<scene>] limits the run. Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';
const PREFIX = process.env.PREFIX || 'after';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);

const page0 =
  () => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page)"><div id="host" style="padding:16px"></div></body></html>`;

// The same Indonesian labels as the Alert and CardFooter checks (MD218, MD220), plus a label of one very long word.
const LONG = 'Saya sudah membaca dan menyetujui';
const MID = ['Simpan semua perubahan', 'Batalkan perubahan'];
const SHORT = ['Batal', 'Simpan'];
const LABELS = {
  long: [LONG, 'Batal'],
  mid: MID,
  short: SHORT,
};
// The buttons each container holds, as the page finds them. `box` is the element whose inner (content) box the buttons must stay in;
// `frame` is the visible card around it, which must itself lie inside the viewport.
const SCENES = {
  confirmation: { frame: '.ef-confirm', box: '.ef-confirm__actions', buttons: '.ef-confirm__btn' },
  toolcall: { frame: '.ef-toolcall', box: '.ef-toolcall__body', buttons: '.ef-toolcall__btn' },
  item: { frame: '.ef-item', box: '.ef-item', buttons: '.ef-item__actions .ef-btn' },
  alertdialog: {
    frame: '.ef-alertdialog__content',
    box: '.ef-alertdialog__footer',
    buttons: '.ef-alertdialog__footer .ef-btn',
    stretchedAt: 520,
  },
  questionnaire: {
    frame: '.ef-questionnaire',
    box: '.ef-questionnaire__actions',
    buttons: '.ef-questionnaire__button:not([hidden])',
  },
  hero: { frame: '.ef-hero__inner', box: '.ef-hero__actions', buttons: '.ef-hero__actions .ef-btn', stretchedAt: 640 },
};
const KINDS = ['long', 'mid', 'short'];

// Runs in the page: renders one scene with the given labels into #host.
const render = ({ scene, labels }) => {
  const C = window.EfolusiDesignSystem_4ffc3d,
    h = React.createElement;
  const [first, second] = labels;
  const btn = (key, text, variant, size) => h(C.Button, { key, size: size || 'md', variant }, text);
  const scenes = {
    confirmation: () =>
      h(C.Confirmation, {
        title: 'Ketentuan platform',
        description: 'Baca dan setujui untuk melanjutkan.',
        rejectLabel: second,
        approveLabel: first,
      }),
    toolcall: () =>
      h(C.ToolCall, {
        name: 'deploy_service',
        status: 'approval',
        args: { service: 'api', environment: 'produksi' },
        rejectLabel: second,
        approveLabel: first,
        onApprove: () => {},
        onReject: () => {},
        defaultOpen: true,
      }),
    item: () =>
      h(
        C.Item,
        { variant: 'outline' },
        h(
          C.ItemContent,
          null,
          h(C.ItemTitle, null, 'Ketentuan platform'),
          h(C.ItemDescription, null, 'Baca dan setujui untuk melanjutkan.'),
        ),
        h(C.ItemActions, null, btn('a', first, 'primary', 'sm'), btn('b', second, 'secondary', 'sm')),
      ),
    // A Button trigger is on the page, as in every real use: AlertDialogAction and AlertDialogCancel only borrow the Button's classes, and the
    // Button's CSS is injected when a Button renders.
    alertdialog: () =>
      h(
        React.Fragment,
        null,
        h(C.Button, { variant: 'secondary' }, 'Buka'),
        h(
          C.AlertDialog,
          { defaultOpen: true },
          h(
            C.AlertDialogContent,
            null,
            h(
              C.AlertDialogHeader,
              null,
              h(C.AlertDialogTitle, null, 'Setujui ketentuan?'),
              h(C.AlertDialogDescription, null, 'Pembaruan berlaku mulai bulan depan.'),
            ),
            h(C.AlertDialogFooter, null, h(C.AlertDialogCancel, null, second), h(C.AlertDialogAction, null, first)),
          ),
        ),
      ),
    questionnaire: () => {
      const items = [{ name: 'a' }, { name: 'b' }];
      return h(
        C.Questionnaire,
        { items, defaultItem: 'a' },
        h(
          C.QuestionnaireItem,
          { name: 'a' },
          h(C.QuestionnaireTitle, null, 'Apakah Anda setuju?'),
          h(C.QuestionnaireChoices, null, h(C.QuestionnaireChoice, { value: 'ya' }, 'Ya')),
        ),
        h(C.QuestionnaireItem, { name: 'b' }, h(C.QuestionnaireTitle, null, 'Pertanyaan kedua')),
        h(
          C.QuestionnaireActions,
          null,
          h(C.QuestionnairePrevious, null, second),
          h(C.QuestionnaireSkip, null, 'Lewati'),
          h(C.QuestionnaireNext, null, first),
        ),
      );
    },
    hero: () =>
      h(C.Hero, {
        title: 'Ketentuan platform',
        sub: 'Baca dan setujui untuk melanjutkan.',
        actions: [btn('a', first, 'primary', 'lg'), btn('b', second, 'secondary', 'lg')],
      }),
  };
  ReactDOM.flushSync(() => ReactDOM.createRoot(document.getElementById('host')).render(scenes[scene]()));
};

// Runs in the page. Everything the checks read about the buttons of one scene.
const measure = ({ frame: frameSel, box: boxSel, buttons: btnSel }) => {
  const r = (el) => el.getBoundingClientRect();
  const box = document.querySelector(boxSel);
  const br0 = r(box),
    bs = getComputedStyle(box);
  const inner = {
    left: br0.left + parseFloat(bs.borderLeftWidth) + parseFloat(bs.paddingLeft),
    right: br0.right - parseFloat(bs.borderRightWidth) - parseFloat(bs.paddingRight),
  };
  // The same button outside any container: a copy in a wide plain box, the reference for "a short label looks as before".
  const free = document.createElement('div');
  free.style.cssText = 'display:flex;width:2000px;position:absolute;top:0;left:0;visibility:hidden';
  document.body.append(free);
  const buttons = [...document.querySelectorAll(btnSel)].map((btn) => {
    const b = r(btn);
    const range = document.createRange();
    range.selectNodeContents(btn);
    const rects = [...range.getClientRects()].filter((x) => x.width > 0);
    const tops = [];
    for (const x of rects) if (!tops.some((t) => Math.abs(t - x.top) < 2)) tops.push(x.top);
    const twin = btn.cloneNode(true);
    free.append(twin);
    const tw = r(twin);
    return {
      text: btn.textContent,
      left: b.left,
      right: b.right,
      width: b.width,
      height: b.height,
      lines: tops.length,
      labelOut: rects.some(
        (x) => x.left < b.left - 0.5 || x.right > b.right + 0.5 || x.top < b.top - 0.5 || x.bottom > b.bottom + 0.5,
      ),
      clippedX: btn.scrollWidth - btn.clientWidth,
      clippedY: btn.scrollHeight - btn.clientHeight,
      ellipsis: getComputedStyle(btn).textOverflow === 'ellipsis',
      freeWidth: tw.width,
      freeHeight: tw.height,
    };
  });
  free.remove();
  return {
    inner,
    boxRight: br0.right,
    frame: { left: r(document.querySelector(frameSel)).left, right: r(document.querySelector(frameSel)).right },
    buttons,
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
  for (const scene of Object.keys(SCENES)) {
    if (ONLY.length && !ONLY.includes(scene)) continue;
    for (const width of [1280, 560, 320])
      for (const theme of ['light', 'dark'])
        for (const kind of KINDS) {
          const where = `${scene}, ${kind} labels, ${width}px ${theme}`;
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
            args: { scene, labels: LABELS[kind] },
          });
          await page.evaluate(() => document.fonts.ready);
          await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
          if (SHOTS) {
            await page.waitForTimeout(300); // the colour transition of a theme change has played
            await page.screenshot({
              path: path.join(SHOTS, `${PREFIX}-${scene}-${kind}-${theme}-${width}.png`),
              fullPage: true,
            });
          }

          const spec = SCENES[scene];
          const m = await page.evaluate(measure, spec);
          check(m.buttons.length >= 2, `${where}: found ${m.buttons.length} buttons, expected 2 or more`);
          m.buttons.forEach((b, i) => {
            const n = `button ${i + 1} "${b.text}"`;
            check(
              b.right <= m.inner.right + 0.5,
              `${where}: ${n} runs to x=${b.right.toFixed(0)}, past the inner edge x=${m.inner.right.toFixed(0)}`,
            );
            check(
              b.left >= m.inner.left - 0.5,
              `${where}: ${n} starts at x=${b.left.toFixed(0)}, before the inner edge x=${m.inner.left.toFixed(0)}`,
            );
            check(b.clippedX <= 1, `${where}: ${n} label is clipped sideways by ${b.clippedX}px`);
            check(
              b.clippedY <= 1,
              `${where}: ${n} label is clipped vertically by ${b.clippedY}px (button ${b.height.toFixed(0)}px high, ${b.lines} lines)`,
            );
            check(!b.ellipsis, `${where}: ${n} label ends in an ellipsis`);
            check(!b.labelOut, `${where}: a line of ${n} lies outside the button`);
            if (kind === 'short' && !(spec.stretchedAt && width <= spec.stretchedAt)) {
              check(b.lines === 1, `${where}: ${n} takes ${b.lines} lines`);
              check(
                Math.abs(b.width - b.freeWidth) <= 0.5,
                `${where}: ${n} is ${b.width.toFixed(1)}px wide in the container, ${b.freeWidth.toFixed(1)}px outside it`,
              );
              check(
                Math.abs(b.height - b.freeHeight) <= 0.5,
                `${where}: ${n} is ${b.height.toFixed(1)}px high in the container, ${b.freeHeight.toFixed(1)}px outside it`,
              );
            }
          });
          check(
            m.boxRight <= m.vw + 0.5,
            `${where}: the container ends at x=${m.boxRight.toFixed(0)}, past the viewport (${m.vw}px)`,
          );
          check(
            m.frame.right <= m.vw + 0.5 && m.frame.left >= -0.5,
            `${where}: the card runs from x=${m.frame.left.toFixed(0)} to x=${m.frame.right.toFixed(0)}, outside the viewport (${m.vw}px)`,
          );
          check(m.scrollX === 0, `${where}: the page scrolls sideways by ${m.scrollX}px (viewport ${m.vw}px)`);
          check(problems.length === 0, `${where}: ${problems.join('; ')}`);
          await ctx.close();
        }
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`actions wrap: ${failures.length} of ${checked} checks FAILED in Chromium`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`actions wrap: ${checked} checks passed in Chromium`);
