// Real Chromium: the action buttons of Confirmation, ToolCall, Item, AlertDialog, Questionnaire, Hero, Dialog, Drawer, Sheet, Card,
// SiteHeader, Banner, Toast and FeatureCard stay inside their container when a label is long (MD221, MD224, MD246), and the DonutChart
// row wraps (MD248). jsdom has no layout, so the geometry is measured here. For every container, at 320, 560 and 1280px (a scene may
// name its own widths; the Dialog, Drawer and Sheet footers also run at 500px, MD259), in light and dark:
//   - every button stays inside the container's inner box, and the page does not scroll sideways;
//   - the whole label is inside its button (no clipping, no ellipsis, no line outside the box);
//   - where a scene sets `rowWrap` (the Dialog, Drawer and Sheet footers), from that width up: buttons that do not fit one row sit in
//     more than one row, and buttons that fit sit in one (a footer that stops wrapping squeezes them into one row instead);
//   - a short label looks as before: one line, and the same width and height as the same button outside the container (not checked
//     where a scene says its buttons are stretched to the container's width on purpose: `stretchedAt`).
// Drawer and Sheet run on every side (MD252). A scene lists `min` (how many buttons it holds, default 2), `kinds` (which label sets it
// runs, default long, mid, short) and `widths`.
// The "xlong" label is wider than any row: only the Button's own wrapping (data-wrap-buttons) keeps it inside, so a container that lost
// its opt-in turns red here even when its row already wraps. The donut scene measures its two parts (figure, legend) instead of buttons.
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
const XLONG = 'Saya sudah membaca dan menyetujui seluruh ketentuan layanan dan kebijakan privasi Efolusi';
const LABELS = {
  xlong: [XLONG, 'Batal'],
  long: [LONG, 'Batal'],
  mid: MID,
  short: SHORT,
};
// The buttons each container holds, as the page finds them. `box` is the element whose inner (content) box the buttons must stay in;
// `frame` is the visible card around it, which must itself lie inside the viewport.
const ALL_KINDS = ['long', 'mid', 'short', 'xlong'];
// The widths of the scenes that set `rowWrap` (MD259): 500px sits between the column below 480px and the 560px run, where the row
// first wraps and a panel is still narrow.
const ROW_WRAP_WIDTHS = [1280, 560, 500, 320];
// A Drawer or Sheet footer: the Dialog footer's rules (a column below 480px, a wrapping row from 480px).
const panelFooter = (kind) => ({
  frame: `.ef-${kind}`,
  box: `.ef-${kind}__footer`,
  buttons: `.ef-${kind}__footer .ef-btn`,
  stretchedAt: 479,
  rowWrap: 480,
  widths: ROW_WRAP_WIDTHS,
  kinds: ALL_KINDS,
});
const SCENES = {
  confirmation: { frame: '.ef-confirm', box: '.ef-confirm__actions', buttons: '.ef-confirm__btn' },
  toolcall: { frame: '.ef-toolcall', box: '.ef-toolcall__body', buttons: '.ef-toolcall__btn' },
  item: {
    frame: '.ef-item',
    box: '.ef-item',
    buttons: '.ef-item__actions .ef-btn',
    kinds: ALL_KINDS,
  },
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
  // MD246. Dialog, Drawer (bottom, its default) and Sheet (right, its default) footers: a column below 480px, so the buttons stretch.
  dialog: {
    frame: '.ef-dialog__content',
    box: '.ef-dialog__footer',
    buttons: '.ef-dialog__footer .ef-btn',
    stretchedAt: 479,
    rowWrap: 480,
    widths: ROW_WRAP_WIDTHS,
    kinds: ALL_KINDS,
  },
  drawer: panelFooter('drawer'),
  sheet: panelFooter('sheet'),
  // MD252: the sides those two defaults do not reach. A left or right panel is min(75vw, 384px) wide: 240px at 320px, narrower than
  // the Dialog.
  drawertop: panelFooter('drawer'),
  drawerleft: panelFooter('drawer'),
  drawerright: panelFooter('drawer'),
  sheettop: panelFooter('sheet'),
  sheetleft: panelFooter('sheet'),
  sheetbottom: panelFooter('sheet'),
  // The action of a card header is one Button, in the second column of the header grid.
  cardaction: {
    frame: '.ef-card',
    box: '.ef-card__header',
    buttons: '.ef-card__action .ef-btn',
    min: 1,
    keep: { selector: '.ef-card__title', share: 0.35 },
    kinds: ALL_KINDS,
  },
  // The header tools leave the bar below 860px (the menu panel shows the primary action): measured at 880 and 1280, and the panel
  // ("siteheaderpanel") at 320 and 560 with the menu open. The header has an account action and the primary action.
  siteheader: {
    frame: '.ef-site-header__inner',
    box: '.ef-site-header__inner > .ef-header-tools',
    buttons: '.ef-site-header__inner > .ef-header-tools .ef-btn',
    widths: [1280, 880],
    kinds: ALL_KINDS,
  },
  siteheaderpanel: {
    frame: '.ef-site-header',
    box: '.ef-site-header__panel-actions',
    buttons: '.ef-site-header__panel-actions .ef-btn',
    widths: [560, 320],
    open: '.ef-site-header__menu',
    // the phone menu stretches its buttons to the panel's width and sets them large on purpose (MD291)
    stretchedAt: 560,
    kinds: ALL_KINDS,
  },
  // Not Buttons: the Banner action is the caller's own link-styled button, the Toast action is its own button, the FeatureCard
  // call to action is a span. One of each.
  // The FeatureCard call to action fills the card's width by layout (a column flex child), so it has no "same as outside" size.
  banner: { frame: '.ef-banner', box: '.ef-banner', buttons: '.ef-banner__action', min: 1, kinds: ALL_KINDS },
  toast: { frame: '.ef-toast', box: '.ef-toast__body', buttons: '.ef-toast__action', min: 1, kinds: ALL_KINDS },
  featurecard: {
    frame: '.ef-feature-card',
    box: '.ef-feature-card',
    buttons: '.ef-feature-card__cta',
    min: 1,
    sameSizeOutside: false,
    kinds: ALL_KINDS,
  },
  // MD248: the donut row (figure, legend) wraps instead of leaving its column.
  donut: {
    frame: '.ef-donut',
    box: '.ef-donut',
    buttons: '.ef-donut__figure, .ef-donut__legend',
    parts: true,
    kinds: ['short'],
  },
};
const KINDS = ['long', 'mid', 'short'];
const WIDTHS = [1280, 560, 320];

// Runs in the page: renders one scene with the given labels into #host.
const render = ({ scene, labels }) => {
  const C = window.EfolusiDesignSystem_4ffc3d,
    h = React.createElement;
  const [first, second] = labels;
  const btn = (key, text, variant, size) => h(C.Button, { key, size: size || 'md', variant }, text);
  const siteHeader = () =>
    h(C.SiteHeader, {
      brand: 'Efolusi',
      links: [
        { href: '#a', label: 'Produk' },
        { href: '#b', label: 'Harga' },
        { href: '#c', label: 'Dokumentasi' },
      ],
      tools: {
        language: { code: 'en', href: '#en' },
        github: '#gh',
        account: { label: second, href: '#masuk' },
        primary: { label: first, href: '#mulai' },
      },
    });
  // Drawer takes `direction` on the root, Sheet takes `side` on the content.
  const panel = (kind, side) =>
    h(
      C[kind],
      { defaultOpen: true, ...(kind === 'Drawer' && side ? { direction: side } : {}) },
      h(
        C[`${kind}Content`],
        kind === 'Sheet' && side ? { side } : null,
        h(
          C[`${kind}Header`],
          null,
          h(C[`${kind}Title`], null, 'Ketentuan platform'),
          h(C[`${kind}Description`], null, 'Baca dan setujui.'),
        ),
        h(C[`${kind}Footer`], null, btn('a', second, 'secondary'), btn('b', first, 'primary')),
      ),
    );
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
    // A Button trigger is on the page, as in every real use. A page with a dialog and no Button is pinned in md245-alertdialog-button-css.test.jsx.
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
    dialog: () =>
      h(
        React.Fragment,
        null,
        h(C.Button, { variant: 'secondary' }, 'Buka'),
        h(
          C.Dialog,
          { defaultOpen: true },
          h(
            C.DialogContent,
            null,
            h(
              C.DialogHeader,
              null,
              h(C.DialogTitle, null, 'Ketentuan platform'),
              h(C.DialogDescription, null, 'Baca dan setujui.'),
            ),
            h(C.DialogFooter, null, btn('a', second, 'secondary'), btn('b', first, 'primary')),
          ),
        ),
      ),
    // The side comes from the scene name; "drawer" and "sheet" alone are the defaults (bottom, right).
    ...Object.fromEntries(
      [
        ['drawer', undefined],
        ...['top', 'left', 'right'].map((side) => [`drawer${side}`, side]),
        ['sheet', undefined],
        ...['top', 'left', 'bottom'].map((side) => [`sheet${side}`, side]),
      ].map(([name, side]) => [name, () => panel(name.startsWith('drawer') ? 'Drawer' : 'Sheet', side)]),
    ),
    cardaction: () =>
      h(
        C.Card,
        null,
        h(
          C.CardHeader,
          null,
          h(C.CardTitle, null, 'Ketentuan platform'),
          h(C.CardDescription, null, 'Baca dan setujui untuk melanjutkan.'),
          h(C.CardAction, null, btn('a', first, 'primary', 'sm')),
        ),
      ),
    siteheader: () => siteHeader(),
    siteheaderpanel: () => siteHeader(),
    banner: () =>
      h(
        C.Banner,
        { tone: 'warning', icon: 'triangle-alert', action: h('button', { className: 'ef-banner__action' }, first) },
        'Kartu Anda akan kedaluwarsa bulan depan.',
      ),
    toast: () =>
      h(
        React.Fragment,
        null,
        h(C.Toaster, null),
        h(() => {
          React.useEffect(() => {
            C.toast.add({ title: 'Berkas dihapus', actionProps: { children: first, onClick: () => {} } });
          }, []);
          return null;
        }),
      ),
    featurecard: () =>
      h(C.FeatureCard, {
        href: '#',
        icon: 'sparkles',
        title: 'Ketentuan platform',
        body: 'Baca dan setujui untuk melanjutkan.',
        cta: first,
      }),
    donut: () =>
      h(C.DonutChart, {
        data: [
          { label: 'Pembayaran', value: 40 },
          { label: 'Langganan', value: 30 },
          { label: 'Pengembalian', value: 20 },
          { label: 'Lainnya', value: 10 },
        ],
        centerLabel: 'Total',
        centerValue: 100,
      }),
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
const measure = ({ frame: frameSel, box: boxSel, buttons: btnSel, keep }) => {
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
      top: b.top,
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
    gap: parseFloat(bs.columnGap) || 0,
    boxRight: br0.right,
    frame: { left: r(document.querySelector(frameSel)).left, right: r(document.querySelector(frameSel)).right },
    buttons,
    keepWidth: keep ? document.querySelector(keep.selector).getBoundingClientRect().width : null,
    // Never negative: with `scrollbar-gutter: stable` (an open phone menu reserves it) the root's scrollWidth is the width without the
    // gutter, 15px under innerWidth with classic scrollbars. That page is not scrolling sideways; only a positive number is.
    scrollX: Math.max(0, document.documentElement.scrollWidth - innerWidth),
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
    for (const width of SCENES[scene].widths || WIDTHS)
      for (const theme of ['light', 'dark'])
        for (const kind of SCENES[scene].kinds || KINDS) {
          const where = `${scene}, ${SCENES[scene].parts ? 'chart' : `${kind} labels`}, ${width}px ${theme}`;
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
          if (SCENES[scene].open) await page.click(SCENES[scene].open);
          await page.waitForSelector(SCENES[scene].buttons.split(',')[0]);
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
          const min = spec.min || 2;
          check(m.buttons.length >= min, `${where}: found ${m.buttons.length} buttons, expected ${min} or more`);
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
            if (spec.parts) return;
            check(b.clippedX <= 1, `${where}: ${n} label is clipped sideways by ${b.clippedX}px`);
            check(
              b.clippedY <= 1,
              `${where}: ${n} label is clipped vertically by ${b.clippedY}px (button ${b.height.toFixed(0)}px high, ${b.lines} lines)`,
            );
            check(!b.ellipsis, `${where}: ${n} label ends in an ellipsis`);
            check(!b.labelOut, `${where}: a line of ${n} lies outside the button`);
            if (
              kind === 'short' &&
              spec.sameSizeOutside !== false &&
              !(spec.stretchedAt && width <= spec.stretchedAt)
            ) {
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
          if (spec.rowWrap && width >= spec.rowWrap) {
            // A row that wraps (MD252): buttons that do not fit side by side go to a second row at their own width, and buttons that
            // fit share one row. A footer that stopped wrapping squeezes them into one row instead; each label then wraps inside
            // its shrunk button and every check above stays green.
            const need = m.buttons.reduce((sum, b) => sum + b.freeWidth, 0) + m.gap * (m.buttons.length - 1);
            const room = m.inner.right - m.inner.left;
            const rows = new Set(m.buttons.map((b) => Math.round(b.top))).size;
            if (need > room + 1)
              check(
                rows > 1,
                `${where}: the buttons need ${need.toFixed(0)}px side by side in a row ${room.toFixed(0)}px wide, and sit in one row (squeezed, not wrapped)`,
              );
            if (need < room - 1)
              check(
                rows === 1,
                `${where}: the buttons fit one row (${need.toFixed(0)}px of ${room.toFixed(0)}px) and sit in ${rows} rows`,
              );
          }
          if (spec.parts) {
            // Wide enough for one row: the figure and the legend share it, as before.
            const [figure, legend] = m.buttons;
            if (width >= 560)
              check(
                Math.abs(figure.top - legend.top) <= figure.height,
                `${where}: the chart left its row at ${width}px (figure top y=${figure.top.toFixed(0)}, legend top y=${legend.top.toFixed(0)})`,
              );
          }
          if (spec.keep)
            check(
              m.keepWidth >= spec.keep.share * (m.inner.right - m.inner.left),
              `${where}: ${spec.keep.selector} is ${m.keepWidth.toFixed(0)}px wide in a box ${(m.inner.right - m.inner.left).toFixed(0)}px wide; the action took its room`,
            );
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
