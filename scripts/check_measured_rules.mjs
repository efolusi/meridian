// Real Chromium: four measured rules from guidelines/details-the-owner-checks.md, on Meridian's own parts, light and dark.
//   1. Lines that join parts end at the parts: every Steps (vertical and horizontal) and Timeline line meets the marker before
//      it and the marker after it within 1 px, and no line shows after the last marker. PromptSteps draws no joining line,
//      and the run checks that it still draws none.
//   2. Text to a control: a Hero's actions stand at least --space-4 (16 px) under the last line of its sub at 1280 px and at
//      least --space-3 (12 px) at 390 px; a FeatureCard badge stands at least --space-3 above the heading. Minimums only.
//   3. Dividers through a tinted ground: in FeatureMatrix (group rows, a hovered row) and Table (a selected row, a hovered
//      row), every cell of every row but the last draws its bottom divider, and the divider's contrast against the cell's
//      ground is at least the plain divider's (--border-default) against a plain cell (--surface-card).
//   4. Card edge: the Thread card, alone and as the Hero picture, draws an edge whose contrast against the page is at least
//      --border-default's against --surface-page, read from the rendered pixels.
// Components come from _ds_bundle.js with React from node_modules, served by a route handler: no server, no network.
// Every failed check is listed; the exit code is 1 when any failed. SHOTS=<dir> saves a PNG per case (PREFIX, default "after").
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { launchOptions } from './chrome_launch.mjs';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';
const PREFIX = process.env.PREFIX || 'after';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const page0 = (theme) => `<!doctype html><html data-theme="${theme}" lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page);color:var(--text-primary)"><div id="host" style="padding:40px"></div></body></html>`;

// Runs in the page: the parts with the props of their demos in site/examples.
const render = () => {
  const C = window.EfolusiDesignSystem_4ffc3d;
  const h = React.createElement;
  const box = (id, width, child) => h('section', { id, style: { width: '100%', maxWidth: width, marginBottom: 48 } }, child);
  const tree = h(React.Fragment, null,
    box('steps-v', 340, h(C.Steps, { current: 1, items: [
      { title: 'Connect your data', description: 'Read-only warehouse credentials.' },
      { title: 'Pick an agent', description: 'Start from a template or blank.' },
      { title: 'First run', description: 'Review the plan before it executes.' }] })),
    box('steps-h', 560, h(C.Steps, { orientation: 'horizontal', current: 2,
      items: [{ title: 'Account' }, { title: 'Workspace' }, { title: 'Invite team' }, { title: 'Done' }] })),
    box('timeline', 520, h(C.Timeline, { 'aria-label': 'Account history', items: [
      { id: 'a', title: 'Security review requested', description: 'Regional deployment questions assigned to solutions.', time: '09:42', actor: 'Ada Obi', tone: 'warning' },
      { id: 'b', title: 'Rollout workshop completed', description: 'Operations named regional owners and the approval path.', time: 'Yesterday', actor: 'Femi Alade' },
      { id: 'c', title: 'Implementation approved', time: '8 Aug', actor: 'June Park', tone: 'success' }] })),
    box('timeline-compact', 520, h(C.Timeline, { compact: true, items: [{ title: 'One' }, { title: 'Two' }, { title: 'Three' }] })),
    box('promptsteps', 520, h(C.PromptSteps, { steps: [{ name: 'a', question: 'Which plan?', options: ['Free', 'Team'] }, { name: 'b', question: 'Region?', options: ['EU', 'US'] }] })),
    box('hero', 1200, h(C.Hero, { title: 'Tools that run on your own machine',
      sub: 'Open source, self-hosted and private by default. Every word comes from your own dictionary.',
      actions: h(React.Fragment, null, h(C.Button, { shape: 'pill', size: 'xl' }, 'Start free'), h(C.Button, { shape: 'pill', size: 'xl', variant: 'secondary' }, 'Read the docs')) })),
    box('featurecard', 360, h(C.FeatureCard, { icon: 'server', title: 'Servers', body: 'Every host in one list.', badge: h(C.Badge, { variant: 'soon' }) })),
    box('matrix', 900, h(C.FeatureMatrix, { label: 'Compare plans',
      plans: [{ id: 'free', name: 'Free' }, { id: 'team', name: 'Team' }, { id: 'company', name: 'Company' }],
      groups: [{ id: 's', label: 'Servers' }, { id: 'a', label: 'Audit' }],
      features: [
        { name: 'Servers', group: 's', values: { free: '3', team: '50', company: 'No limit' } },
        { name: 'Kubernetes clusters', group: 's', values: { free: false, team: true, company: true } },
        { name: 'Audit log', group: 'a', values: { free: '7 days', team: '90 days', company: '1 year' } },
        { name: 'Log export', group: 'a', values: { free: false, team: 'soon', company: 'soon' } }] })),
    box('table', 700, h(C.Table, { label: 'Runs', selectable: true, defaultSelected: ['b'], rowKey: (r) => r.id, onRowClick: () => {},
      columns: [{ key: 'name', label: 'Agent' }, { key: 'runs', label: 'Runs' }],
      rows: [{ id: 'a', name: 'Inbox triager', runs: 412 }, { id: 'b', name: 'Flight rebooking', runs: 128 }, { id: 'c', name: 'Refund handler', runs: 36 }, { id: 'd', name: 'Notes', runs: 9 }] })),
    box('thread', 560, h(C.Thread, { label: 'An agent asks first', animate: false },
      h(C.ThreadMessage, { from: 'person', author: 'You' }, h(C.Bubble, { align: 'end' }, h(C.BubbleContent, null, 'Post the note tonight at 19:00.'))))),
    box('hero-visual', 1200, h(C.Hero, { align: 'start', title: 'Post from your own computer.', sub: 'Your agent asks before it posts.',
      actions: h(C.Button, { shape: 'pill', size: 'lg' }, 'Install'),
      visual: h(C.Thread, { label: 'The agent asks first', animate: false },
        h(C.ThreadMessage, { from: 'person', author: 'You' }, h(C.Bubble, { align: 'end' }, h(C.BubbleContent, null, 'Post the note tonight.')))) })),
  );
  ReactDOM.flushSync(() => ReactDOM.createRoot(document.getElementById('host')).render(tree));
};

// Runs in the page: every number the checks read.
const measure = () => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; };
  const shown = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0; };
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const cx = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (css) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data]; };
  const tokenColor = (name) => { const p = document.createElement('div'); p.style.color = `var(${name})`; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return rgba(c); };
  const ground = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) return c; } return tokenColor('--surface-page'); };

  // 1. lines
  const lines = [];
  for (const [id, item, marker, line] of [
    ['steps-v', '.ef-steps__item', '.ef-steps__marker', '.ef-steps__line'],
    ['steps-h', '.ef-steps__item', '.ef-steps__marker', '.ef-steps__line'],
    ['timeline', '.ef-timeline__item', '.ef-timeline__marker', '.ef-timeline__line'],
    ['timeline-compact', '.ef-timeline__item', '.ef-timeline__marker', '.ef-timeline__line'],
  ]) {
    const items = [...document.querySelectorAll(`#${id} ${item}`)];
    const horizontal = id === 'steps-h';
    items.forEach((it, i) => {
      const l = it.querySelector(line);
      const visible = l && shown(l);
      if (i === items.length - 1) { lines.push({ id, i, last: true, visible }); return; }
      const m0 = r(it.querySelector(marker)), m1 = r(items[i + 1].querySelector(marker));
      const b = visible ? r(l) : null;
      lines.push(horizontal
        ? { id, i, visible, start: b && b.left - m0.right, end: b && m1.left - b.right }
        : { id, i, visible, start: b && b.top - m0.bottom, end: b && m1.top - b.bottom });
    });
  }
  const promptLines = document.querySelectorAll('#promptsteps [class*="line"], #promptsteps [class*="rail"]').length;

  // 2. text to control gaps
  const lastLine = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()]; return rs.reduce((a, b) => (b.bottom > a.bottom ? b : a)); };
  const firstLine = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()]; return rs.reduce((a, b) => (b.top < a.top ? b : a)); };
  const gaps = {
    heroSubToActions: r(document.querySelector('#hero .ef-hero__actions')).top - lastLine(document.querySelector('#hero .ef-hero__sub')).bottom,
    badgeToHeading: firstLine(document.querySelector('#featurecard .ef-feature-card__title')).top - r(document.querySelector('#featurecard .ef-badge')).bottom,
  };

  // 3. dividers
  const lum = ([r0, g0, b0]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r0) + 0.7152 * f(g0) + 0.0722 * f(b0); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const plain = ratio(tokenColor('--border-default'), tokenColor('--surface-card'));
  const dividers = [];
  for (const id of ['matrix', 'table']) {
    const rows = [...document.querySelectorAll(`#${id} tbody tr`)].filter(shown);
    rows.forEach((tr, i) => {
      if (i === rows.length - 1) return;
      const tinted = tr.matches(':hover') ? 'hover' : tr.className.includes('sel') ? 'selected' : tr.querySelector('th[scope="rowgroup"]') ? 'group' : 'plain';
      [...tr.children].filter(shown).forEach((cell, j) => {
        const s = getComputedStyle(cell);
        const w = parseFloat(s.borderBottomWidth);
        const drawn = s.borderBottomStyle !== 'none' && w >= 1;
        const c = ratio(rgba(s.borderBottomColor), ground(cell));
        dividers.push({ id, row: i, col: j, tinted, drawn, ratio: c, plainRef: ratio(tokenColor('--border-default'), ground(cell.closest('table'))) });
      });
    });
  }

  // 4. card edge: where it is drawn, in page pixels
  const edges = ['thread', 'hero-visual'].map((id) => ({ id, box: r(document.querySelector(`#${id} .ef-thread`)) }));
  const edgeRef = ratio(tokenColor('--border-default'), tokenColor('--surface-page'));
  const page = tokenColor('--surface-page');
  return { lines, promptLines, gaps, dividers, plain, edges, edgeRef, page, ratioSrc: ratio.toString() };
};

const browser = await chromium.launch(launchOptions({ args: ['--hide-scrollbars'] }));
let checked = 0;
const failures = [];
const report = {};
const check = (cond, msg) => { checked += 1; if (!cond) failures.push(msg); };
if (SHOTS) await mkdir(SHOTS, { recursive: true });

// Reads one pixel from a PNG screenshot by drawing it into a canvas of the same page.
const pixel = (page, png, x, y) => page.evaluate(async ({ b64, x, y }) => {
  const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const cx = c.getContext('2d'); cx.drawImage(img, 0, 0); return [...cx.getImageData(x, y, 1, 1).data];
}, { b64: png.toString('base64'), x, y });
const lum = ([r0, g0, b0]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r0) + 0.7152 * f(g0) + 0.0722 * f(b0); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const f2 = (n) => (n == null ? 'none' : n.toFixed(2));

try {
  for (const theme of ['light', 'dark']) {
    for (const width of [1280, 390]) {
      const where = `${theme} ${width}`;
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: theme === 'dark' ? 'light' : 'dark' });
      const page = await ctx.newPage();
      const problems = [];
      page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
      await page.route(`${ORIGIN}/**`, async (route) => {
        const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
        if (pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: page0(theme) });
        const file = path.join(root, pathname);
        if (!file.startsWith(root)) return route.fulfill({ status: 403, body: '' });
        try { await route.fulfill({ status: 200, contentType: types[path.extname(file)] || 'application/octet-stream', body: await readFile(file) }); }
        catch { await route.fulfill({ status: 404, body: '' }); }
      });
      await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
      const errors = await page.evaluate(() => window.EfolusiDesignSystem_4ffc3d.__errors);
      check(errors.length === 0, `${where}: the bundle has errors ${JSON.stringify(errors)}`);
      await page.evaluate(render);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      // hover a plain body row of each table, so a hovered ground is measured too
      for (const sel of ['#matrix tbody tr:has(th[scope="row"])', '#table tbody tr:not(.ef-table__row--sel)']) {
        const box = await page.locator(sel).first().boundingBox();
        if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      }
      await page.waitForTimeout(150);
      const m = await page.evaluate(measure);

      for (const l of m.lines) {
        if (l.last) { check(!l.visible, `${where}: ${l.id} draws a line after its last marker (a stub)`); continue; }
        check(l.visible, `${where}: ${l.id} line ${l.i + 1} is not drawn`);
        check(l.visible && Math.abs(l.start) <= 1, `${where}: ${l.id} line ${l.i + 1} starts ${f2(l.start)} px from its marker`);
        check(l.visible && Math.abs(l.end) <= 1, `${where}: ${l.id} line ${l.i + 1} ends ${f2(l.end)} px from the next marker`);
      }
      check(m.promptLines === 0, `${where}: PromptSteps now draws ${m.promptLines} joining parts; add them to this check`);

      const textMin = width >= 640 ? 16 : 12;
      check(m.gaps.heroSubToActions >= textMin - 1, `${where}: Hero actions stand ${f2(m.gaps.heroSubToActions)} px under the sub, want >= ${textMin}`);
      check(m.gaps.badgeToHeading >= 12 - 1, `${where}: the FeatureCard badge stands ${f2(m.gaps.badgeToHeading)} px above the heading, want >= 12`);

      for (const d of m.dividers) {
        check(d.drawn, `${where}: ${d.id} row ${d.row + 1} cell ${d.col + 1} (${d.tinted}) draws no divider`);
        // the plain divider on this table's own plain ground (a card, or the page under a bare Table)
        const ref = Math.min(m.plain, d.plainRef);
        if (d.tinted !== 'plain') check(d.ratio >= ref - 0.005, `${where}: ${d.id} row ${d.row + 1} cell ${d.col + 1} (${d.tinted}) divider ${f2(d.ratio)}:1 < plain ${f2(ref)}:1`);
      }

      const shot = await page.screenshot({ fullPage: true });
      for (const e of m.edges) {
        const y = Math.round(e.box.top + e.box.height / 2 + (await page.evaluate(() => scrollY)));
        const x = Math.round(e.box.left);
        const edge = await pixel(page, shot, x, y);
        const c = ratio(edge, m.page);
        check(c >= m.edgeRef - 0.02, `${where}: the ${e.id} card edge reads ${f2(c)}:1 against the page, want >= ${f2(m.edgeRef)}:1`);
        report[`${where} ${e.id} edge`] = f2(c);
      }
      report[`${where} plain divider`] = f2(m.plain);
      report[`${where} lowest tinted divider`] = f2(Math.min(...m.dividers.filter((d) => d.tinted !== 'plain').map((d) => d.ratio)));
      report[`${where} hero gap / badge gap`] = `${f2(m.gaps.heroSubToActions)} / ${f2(m.gaps.badgeToHeading)}`;
      report[`${where} worst line end`] = f2(Math.max(...m.lines.filter((l) => !l.last && l.visible).flatMap((l) => [Math.abs(l.start), Math.abs(l.end)])));
      check(problems.length === 0, `${where}: ${problems.join('; ')}`);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${PREFIX}-${theme}-${width}.png`), fullPage: true });
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
if (process.env.REPORT) console.log(JSON.stringify(report, null, 1));
if (failures.length) {
  console.error(`measured rules: ${failures.length} of ${checked} checks FAILED in Chromium`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`measured rules: ${checked} checks passed in Chromium`);
