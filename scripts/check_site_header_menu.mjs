// Real Chromium: the phone menu of SiteHeader lies over the page. jsdom has no layout, so the geometry is measured here.
// At 320, 360 and 390px (touch), light and dark, for the React component and for the same markup wired by browser/marketing.js:
//   - opening the menu moves nothing: the document, the first heading and the bar keep their height and place;
//   - the panel lies under the bar, inside the viewport, over a scrim from --overlay-scrim; the scrim is what a tap below the panel hits;
//   - the page behind does not scroll while the menu is open, and its scroll position is the same after it closes;
//   - the first link's ring shows after a keyboard open and not after a tap; the panel rows have no corner at rest; a focused
//     row's ring has the 16px corner (--radius-md) and lies inside the panel's padding box, so nothing clips it; the current
//     desktop link has a 16px corner;
//   - focus goes into the panel on opening and back to the menu button on closing (Escape, the close button, the scrim, a link);
//   - the button's name and aria-expanded follow the state; the panel is a labelled navigation, not a dialog;
//   - layout: link rows 44px high and as wide as the panel, then the primary and under it the account action, as wide as the panel
//     and at least 44px high, then
//     the header tools in one row (language, theme, GitHub), each 44px high, the theme and GitHub buttons 44px square, the gaps
//     between them equal within 1px; the bar shows no tools at a phone width;
//   - a window widened to 1280px with the menu open lets go of the page and closes the menu; at 1280px the bar is a single row, the
//     panel and the scrim are not shown, and the menu button is hidden;
//   - one left and one right edge: the rows, the actions and the first tool start where the brand starts, and the rows and the actions
//     end where the menu button ends, at 320px, 390px and the fold itself, for the default fold and every site-header-folds file, with
//     the default gutter and with a site's own gutter and maximum width; the ring of every row still lies inside the panel;
//   - motion: the panel and the scrim fade in over 250ms and the menu icon cross-fades to the X over 120ms, while aria-expanded and the
//     focus are already right; under reduced motion nothing fades; closing is at once;
//   - links: a header, a footer, a Link and a Button link to another site pass the site check (scripts/check_outside_links.mjs), an
//     address on the page's own host stays in the tab, and a link written by hand without the new tab fails it.
//   - a hostile site stylesheet loaded after Meridian (unlayered: header a{display:block;width:100%}, header div{flex-direction:
//     column}, and more) still leaves language, theme and GitHub one row of 44px boxes (header standard, line 45);
//   - the shared phone-menu check (scripts/check_phone_menu.mjs, the one each site runs in its CI) passes SiteHeader at 320 and
//     390px (its GitHub here is a sample #github link, so not required), and fails a hand-made menu with a hreflang link row and a full-width theme row.
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// Every failed case is collected and listed; the exit code is 1 when any failed.
// SHOTS=<dir> saves a PNG of the closed and open state per case, named <PREFIX>-<mode>-<theme>-<width>-<state>.png (PREFIX "after").
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { launchOptions } from './chrome_launch.mjs';
import { checkPhoneMenu } from './check_phone_menu.mjs';
import { judgeLinks, readLinks } from './check_outside_links.mjs';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';
const PREFIX = process.env.PREFIX || 'after';

const page0 = (
  fold,
) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/styles.css">${fold === 859 ? '' : `<link rel="stylesheet" href="/site-header-folds/${fold}.css">`}
<style>html{scroll-padding-top:32px}</style>
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page)"><div id="host"></div></body></html>`;

// Runs in the page: the header and a page long enough to scroll. `mode` "plain" copies the markup React made into a container React
// does not own and lets browser/marketing.js wire it, as a site without React does.
const render = async ({ mode, banner, fold }) => {
  const C = window.EfolusiDesignSystem_4ffc3d;
  const h = React.createElement;
  const host = document.getElementById('host');
  const tree = h(
    React.Fragment,
    null,
    banner
      ? h(
          'div',
          { id: 'banner', style: { height: '40px', background: 'var(--surface-sunken)' } },
          'An announcement above the bar',
        )
      : null,
    h(C.SiteHeader, {
      fold,
      brand: 'Komando',
      brandHref: '#',
      links: [
        { href: '#docs', label: 'Docs', current: true },
        { href: '#pricing', label: 'Pricing' },
        { href: '#security', label: 'Security' },
      ],
      tools: {
        language: { code: 'id', href: '#id' },
        github: '#github',
        account: { label: 'Sign in', href: '#sign-in' },
        primary: { label: 'Start free', href: '#start' },
      },
    }),
    h(
      'main',
      { id: 'main', style: { padding: '24px 24px 4000px' } },
      h('h1', null, 'A page that scrolls'),
      h('p', null, 'The text under the header.'),
    ),
  );
  const root = ReactDOM.createRoot(host);
  ReactDOM.flushSync(() => root.render(tree));
  // the glyphs of the menu button load once
  await new Promise((r) => setTimeout(r, 300));
  if (mode === 'plain') {
    const html = host.innerHTML;
    root.unmount();
    host.innerHTML = html;
    // marketing.js wires what is on the page when it loads
    await import('/browser/marketing.js');
  }
};

// Runs in the page. Everything the checks read in one state.
const measure = () => {
  const q = (s) => document.querySelector(s);
  const rect = (el) => {
    // the element may not exist (a header without the scrim): every number is then 0
    const r = el ? el.getBoundingClientRect() : { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  };
  const shown = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  const header = q('[data-slot="site-header"]');
  const button = q('.ef-site-header__menu');
  const panel = q('.ef-site-header__panel');
  const scrim = q('.ef-site-header__scrim');
  const panelStyle = getComputedStyle(panel);
  const links = [...panel.querySelectorAll('.ef-site-header__panel-nav a')].map(rect);
  const buttons = [...panel.querySelectorAll('.ef-site-header__panel-actions .ef-btn')].map((b) => ({
    ...rect(b),
    text: b.textContent,
  }));
  const tools = [...panel.querySelectorAll('.ef-header-tools > *')].map((t) => ({
    ...rect(t),
    what: t.getAttribute('data-slot') || (t.classList.contains('ef-header-tools__github') ? 'github' : t.className),
  }));
  const active = document.activeElement;
  const x = Math.round(innerWidth / 2);
  const panelBottom = shown(panel) ? panel.getBoundingClientRect().bottom : 0;
  const y = Math.min(innerHeight - 8, Math.round(panelBottom + 24));
  const hit = document.elementFromPoint(x, y);
  return {
    vw: innerWidth,
    vh: innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
    scrollY: Math.round(scrollY),
    htmlOverflow: getComputedStyle(document.documentElement).overflowY,
    h1Top: Math.round(rect(q('h1')).top + scrollY),
    header: rect(header),
    expanded: button.getAttribute('aria-expanded'),
    name: button.getAttribute('aria-label'),
    buttonShown: shown(button),
    buttonRect: rect(button),
    brandRect: rect(q('.ef-site-header__brand')),
    panelOpen: panel.hasAttribute('data-open'),
    panelShown: shown(panel),
    panelPosition: panelStyle.position,
    panelRect: rect(panel),
    panelPad: { left: parseFloat(panelStyle.paddingLeft), right: parseFloat(panelStyle.paddingRight) },
    scrimShown: shown(scrim),
    scrimRect: rect(scrim),
    scrimColor: scrim ? getComputedStyle(scrim).backgroundColor : 'rgba(0, 0, 0, 0)',
    hit: { x, y, scrim: hit === scrim, below: y > panelBottom, tag: hit?.tagName, cls: String(hit?.className || '') },
    focus: {
      onButton: active === button,
      inPanel: panel.contains(active),
      what: `${active?.tagName}.${String(active?.className || '').slice(0, 40)}`,
    },
    // both icons are always drawn; the one that shows is the opaque one
    icons: [...button.querySelectorAll('[data-slot="icon"]')]
      .filter((i) => shown(i) && Number(getComputedStyle(i).opacity) > 0.5)
      .map((i) => i.getAttribute('data-icon')),
    panelScroll: { scrollHeight: panel.scrollHeight, clientHeight: panel.clientHeight },
    layoutLeft: Math.round(rect(q('h1')).left),
    clientWidth: document.documentElement.clientWidth,
    // the width the page lays out in: the root's clientWidth drops the scrollbar when the page is locked even if the gutter is kept
    pageWidth: document.body.getBoundingClientRect().width,
    navLabel: panel.querySelector('nav')?.getAttribute('aria-label'),
    dialog:
      !!panel.closest('[role="dialog"],[aria-modal]') || panel.hasAttribute('role') || panel.hasAttribute('aria-modal'),
    links,
    buttons,
    tools,
    bar: ['.ef-site-header__brand', '.ef-site-header__nav', '.ef-site-header__inner > .ef-header-tools'].map((s) => {
      const el = q(s);
      return { s, shown: shown(el), ...(shown(el) ? rect(el) : {}) };
    }),
  };
};

// Runs in the page: how far the focused row's ring lies inside the panel's padding box, on each side. The panel scrolls, so it clips the
// rest. The ring is the row grown by the largest box-shadow spread.
const ringRoom = () => {
  const panel = document.querySelector('.ef-site-header__panel');
  const link = document.activeElement;
  const spreads = [
    ...getComputedStyle(link).boxShadow.matchAll(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px/g),
  ].map((m) => Math.max(0, Number(m[4])));
  const spread = Math.max(0, ...spreads);
  const r = link.getBoundingClientRect();
  const p = panel.getBoundingClientRect();
  const left = p.left + panel.clientLeft;
  const top = p.top + panel.clientTop;
  return {
    row: link.matches('.ef-site-header__panel-nav a'),
    spread,
    left: r.left - spread - left,
    right: left + panel.clientWidth - (r.right + spread),
    top: r.top - spread - top,
    bottom: top + panel.clientHeight - (r.bottom + spread),
  };
};

// Runs in the page: opens the menu and reads the fades before they end. The state is read in the same turn the menu opened, so a state
// that waits for a fade is seen; the opacities are read at both ends of each fade by setting its clock, so a slow machine changes nothing.
const openAndReadFades = async () => {
  const button = document.querySelector('.ef-site-header__menu');
  const panel = document.querySelector('.ef-site-header__panel');
  const parts = {
    panel,
    scrim: document.querySelector('.ef-site-header__scrim'),
    menu: button.querySelector('[data-icon="menu"]'),
    x: button.querySelector('[data-icon="x"]'),
  };
  button.click();
  await new Promise((r) => setTimeout(r, 0));
  const state = {
    expanded: button.getAttribute('aria-expanded'),
    focusInPanel: panel.contains(document.activeElement),
  };
  const fades = {};
  for (const [name, el] of Object.entries(parts)) {
    const running = el.getAnimations();
    const opacity = () => Number(getComputedStyle(el).opacity);
    for (const a of running) {
      a.pause();
      a.currentTime = 0;
    }
    const from = opacity();
    const what = running.map((a) => `${a.animationName || a.transitionProperty} ${a.effect.getTiming().duration}ms`);
    for (const a of running) a.finish();
    fades[name] = { what: what.join(', '), from, to: opacity() };
  }
  return { state, fades };
};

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
const skipped = [];
const check = (cond, msg) => {
  checked += 1;
  if (!cond) failures.push(msg);
};
if (SHOTS) await mkdir(SHOTS, { recursive: true });

async function start(
  width,
  theme,
  mode,
  {
    reducedMotion = 'no-preference',
    height = 760,
    banner = false,
    touch = width < 860,
    from = browser,
    hostile = false,
    fold = 859,
    siteCss = '',
  } = {},
) {
  const ctx = await from.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 2,
    reducedMotion,
    colorScheme: theme === 'dark' ? 'light' : 'dark', // the device scheme is the opposite on purpose: only data-theme may decide
  });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  await page.route(`${ORIGIN}/**`, async (route) => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    if (pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: page0(fold) });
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
  await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  await page.evaluate(render, { mode, banner, fold });
  if (siteCss) await page.addStyleTag({ content: siteCss });
  if (hostile) await page.addStyleTag({ content: HOSTILE_CSS });
  // the ThemeToggle follows the device scheme when it mounts; the run wants the theme it asked for
  await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  return { ctx, page, problems };
}

// A site stylesheet that reaches into the header, loaded after Meridian and outside its cascade layer, so it wins over every
// layered rule of the same importance whatever the specificity.
const HOSTILE_CSS = `header a,header button{display:block;width:100%;min-width:100%;height:auto;flex:1 1 100%}
header div,header nav{display:block;flex-direction:column}
.ef-site-header__panel div{display:grid;grid-template-columns:1fr;flex-direction:column;width:100%}
.ef-site-header__panel .ef-header-tools>*{width:100%;height:60px}`;

const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
// A tap that finds nothing to tap is a failed check, not a crash: the rest of the run still reports. The tap lands on the middle of the
// element where it is: Playwright's own tap and click scroll the element into view first, and with the page's scroll-padding-top that
// moves the page and hides the moves the checks look for.
// `touch` says which input the context has: a phone-width window with touch taps, a narrowed desktop window (hasTouch off) clicks.
const tap = async (page, selector, { touch = page.viewportSize().width < 860 } = {}) => {
  const box = await page
    .locator(selector)
    .first()
    .boundingBox({ timeout: 3000 })
    .catch(() => null);
  if (!box) {
    checked += 1;
    failures.push(`nothing to tap for ${selector}`);
    return;
  }
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
};

try {
  for (const mode of ['react', 'plain'])
    for (const width of [320, 360, 390])
      for (const theme of ['light', 'dark']) {
        const where = `${mode}, ${width}px ${theme}`;
        const { ctx, page, problems } = await start(width, theme, mode);
        const shot = (state) =>
          SHOTS
            ? page.screenshot({ path: path.join(SHOTS, `${PREFIX}-${mode}-${theme}-${width}-${state}.png`) })
            : null;
        await shot('closed');
        await page.evaluate(() => window.scrollTo(0, 300));
        await page.waitForTimeout(100);
        const closed = await page.evaluate(measure);
        check(
          closed.expanded === 'false' && closed.name === 'Menu',
          `${where}: closed, the button reads expanded=${closed.expanded} name="${closed.name}"`,
        );
        check(
          closed.buttonShown && !closed.panelShown && !closed.scrimShown,
          `${where}: closed, the button is ${closed.buttonShown ? 'shown' : 'hidden'}, panel ${closed.panelShown}, scrim ${closed.scrimShown}`,
        );
        check(closed.scrollY === 300, `${where}: the test page did not scroll to 300 (${closed.scrollY})`);

        await tap(page, '.ef-site-header__menu');
        await page.waitForTimeout(300);
        const o = await page.evaluate(measure);
        await shot('open');
        // The ring on the first link shows only after a keyboard open (the header standard); a pointer or touch open shows none.
        // At rest the rows have no corner (border-radius 0) whatever corner the desktop link takes; a focused row's ring takes
        // --radius-md (16px), on every corner, and lies inside the panel's padding box (the panel scrolls, so it clips the rest).
        const ring = () =>
          page.evaluate(() => {
            const a = document.activeElement;
            const panel = document.querySelector('.ef-site-header__panel');
            return {
              first: a === panel.querySelector('a[href]'),
              visible: a.matches(':focus-visible'),
              shadow: getComputedStyle(a).boxShadow,
              radius: getComputedStyle(panel.querySelector('a[href]')).borderTopLeftRadius,
              corners: ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(
                (c) => getComputedStyle(a)[`border${c}Radius`],
              ),
            };
          });
        const tapped = await ring();
        check(tapped.first, `${where}: after a tap open, focus is not on the first link`);
        check(
          !tapped.visible && tapped.shadow === 'none',
          `${where}: after a tap open, the first link shows a ring (focus-visible ${tapped.visible}, box-shadow ${tapped.shadow})`,
        );
        check(tapped.radius === '0px', `${where}: the panel row has a ${tapped.radius} corner at rest, expected none`);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(150);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        const keyed = await ring();
        check(
          keyed.first && keyed.visible && keyed.shadow !== 'none',
          `${where}: after a keyboard open, the first link has focus ${keyed.first}, focus-visible ${keyed.visible}, box-shadow ${keyed.shadow}`,
        );
        check(
          keyed.corners.every((c) => c === '16px'),
          `${where}: the focused row's ring has corners ${keyed.corners.join(' ')}, expected 16px (--radius-md)`,
        );
        // The ring's painted box (the row grown by the largest box-shadow spread) lies inside the panel's padding box on all four
        // sides, at least 2px from its edge, so the ring is neither cut off nor as wide as the panel.
        const clip = await page.evaluate(ringRoom);
        check(clip.spread > 0, `${where}: the focused row's box-shadow has no spread, so no ring was measured`);
        for (const side of ['left', 'right', 'top', 'bottom'])
          check(
            clip[side] >= 2,
            `${where}: the focused row's ring is ${clip[side].toFixed(1)}px inside the panel's ${side} edge, expected at least 2`,
          );
        // The ring of a focused row has room under the bar: the ring (4px out) starts below the panel's top edge.
        const room = await page.evaluate(() => {
          const panel = document.querySelector('.ef-site-header__panel');
          const link = panel.querySelector('a[href]');
          return (
            link.getBoundingClientRect().top -
            4 -
            (panel.getBoundingClientRect().top + parseFloat(getComputedStyle(panel).borderTopWidth))
          );
        });
        check(
          room >= 2,
          `${where}: the first row's focus ring is ${room.toFixed(1)}px from the bar's bottom line, expected at least 2`,
        );
        // Every tool's tooltip on keyboard focus stays inside the viewport.
        for (const [name, sel, tipSel] of [
          ['language', '.ef-site-header__panel [data-slot="header-language"]', '.ef-header-tools__tip'],
          ['theme', '.ef-site-header__panel [data-slot="theme-toggle"]', '.ef-theme-toggle__tip'],
          ['GitHub', '.ef-site-header__panel .ef-header-tools__github', '.ef-header-tools__tip'],
        ]) {
          let on = false;
          for (let i = 0; i < 12 && !on; i += 1) {
            await page.keyboard.press('Tab');
            on = await page.evaluate((q) => document.activeElement === document.querySelector(q), sel);
          }
          check(on, `${where}: Tab never reached the ${name} tool in the menu`);
          if (!on) continue;
          const tip = await page.evaluate(
            ([q, t]) => {
              // The theme toggle draws both faces, each with its tip; the shown face's tip is the one with a size.
              const tips = [...document.querySelector(q).querySelectorAll(t)].map((e) => e.getBoundingClientRect());
              const r = tips.find((x) => x.width > 1) || tips[0];
              return { left: r.left, right: r.right, w: r.width };
            },
            [sel, tipSel],
          );
          check(
            tip.w > 1 && tip.left >= 0 && tip.right <= width,
            `${where}: the ${name} tooltip spans ${tip.left.toFixed(0)} to ${tip.right.toFixed(0)}px in a ${width}px viewport`,
          );
        }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(150);
        await tap(page, '.ef-site-header__menu');
        await page.waitForTimeout(300);
        check(
          o.expanded === 'true' && o.panelOpen && o.panelShown,
          `${where}: open, expanded=${o.expanded}, data-open ${o.panelOpen}, panel shown ${o.panelShown}`,
        );
        check(o.name === 'Menu', `${where}: open, the button is named "${o.name}"`);
        check(
          o.icons.length === 1 && o.icons[0] === 'x',
          `${where}: open, the menu button shows ${JSON.stringify(o.icons)}, expected one X`,
        );
        check(
          closed.icons.length === 1 && closed.icons[0] === 'menu',
          `${where}: closed, the menu button shows ${JSON.stringify(closed.icons)}, expected one menu icon`,
        );
        check(
          o.scrollHeight === closed.scrollHeight,
          `${where}: opening the menu changed the document height from ${closed.scrollHeight}px to ${o.scrollHeight}px`,
        );
        check(
          o.h1Top === closed.h1Top,
          `${where}: opening the menu moved the first heading from y=${closed.h1Top} to y=${o.h1Top}`,
        );
        check(
          near(o.header.height, closed.header.height, 0.5),
          `${where}: the bar grew from ${closed.header.height}px to ${o.header.height}px`,
        );
        check(
          o.panelPosition === 'absolute',
          `${where}: the open panel is position:${o.panelPosition}, not out of the flow`,
        );
        check(
          near(o.panelRect.top, o.header.bottom, 1),
          `${where}: the panel starts at y=${o.panelRect.top.toFixed(0)}, the bar ends at y=${o.header.bottom.toFixed(0)}`,
        );
        check(
          o.panelRect.left >= -0.5 && o.panelRect.right <= o.vw + 0.5,
          `${where}: the panel runs from x=${o.panelRect.left.toFixed(0)} to x=${o.panelRect.right.toFixed(0)}, outside the viewport (${o.vw}px)`,
        );
        check(
          o.panelRect.bottom <= o.vh + 0.5,
          `${where}: the panel ends at y=${o.panelRect.bottom.toFixed(0)}, below the viewport (${o.vh}px)`,
        );
        check(
          o.scrimShown && near(o.scrimRect.top, o.header.bottom, 1) && o.scrimRect.height >= o.vh - o.header.bottom - 1,
          `${where}: the scrim is ${o.scrimShown ? `${o.scrimRect.height.toFixed(0)}px high from y=${o.scrimRect.top.toFixed(0)}` : 'not shown'}`,
        );
        check(o.scrimColor !== 'rgba(0, 0, 0, 0)', `${where}: the scrim has no colour`);
        check(
          o.hit.below && o.hit.scrim,
          `${where}: a tap at (${o.hit.x}, ${o.hit.y}) below the panel hits <${o.hit.tag} class="${o.hit.cls}">, not the scrim`,
        );
        check(o.htmlOverflow === 'hidden', `${where}: open, the page can still scroll (overflow-y ${o.htmlOverflow})`);
        check(o.scrollY === 300, `${where}: opening the menu moved the page from y=300 to y=${o.scrollY}`);
        await page.mouse.move(o.vw / 2, o.vh - 20);
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(150);
        const scrolled = await page.evaluate(() => Math.round(scrollY));
        check(scrolled === 300, `${where}: the page scrolled to y=${scrolled} behind the open menu`);
        check(o.focus.inPanel, `${where}: on opening, focus is on ${o.focus.what}, not in the panel`);
        check(o.navLabel === 'Menu', `${where}: the panel navigation is named "${o.navLabel}"`);
        check(!o.dialog, `${where}: the panel is a dialog`);
        check(o.links.length === 3, `${where}: the panel shows ${o.links.length} links, expected 3`);
        const innerLeft = o.panelRect.left + o.panelPad.left;
        const innerRight = o.panelRect.right - o.panelPad.right;
        const innerW = innerRight - innerLeft;
        o.links.forEach((l, i) => {
          check(l.height >= 43.5, `${where}: link ${i + 1} is ${l.height.toFixed(0)}px high, under 44px`);
          check(
            l.width >= innerW - 1,
            `${where}: link ${i + 1} is ${l.width.toFixed(0)}px wide in a panel ${innerW.toFixed(0)}px wide (a row spans the width)`,
          );
        });
        check(!o.bar[2].shown, `${where}: the bar still shows the header tools at a phone width`);
        check(
          o.buttons.length === 2,
          `${where}: the panel shows ${o.buttons.length} action buttons, expected the primary and the account`,
        );
        if (o.buttons.length === 2)
          check(
            o.buttons[0].text === 'Start free' &&
              o.buttons[1].text === 'Sign in' &&
              o.buttons[1].top >= o.buttons[0].bottom,
            `${where}: the primary is not on top of the account action (order: ${o.buttons.map((b) => b.text).join(', ')})`,
          );
        o.buttons.forEach((b) => {
          check(
            near(b.width, innerW, 1),
            `${where}: button "${b.text}" is ${b.width.toFixed(0)}px wide in a panel ${innerW.toFixed(0)}px wide`,
          );
          check(b.height >= 43.5, `${where}: button "${b.text}" is ${b.height.toFixed(0)}px high, under 44px`);
          check(b.top >= (o.links[2]?.bottom ?? 0), `${where}: button "${b.text}" starts above the last link`);
        });
        check(
          JSON.stringify(o.tools.map((t) => t.what)) === JSON.stringify(['header-language', 'theme-toggle', 'github']),
          `${where}: the tools in the panel are ${JSON.stringify(o.tools.map((t) => t.what))}`,
        );
        o.tools.forEach((t) => {
          check(near(t.height, 44, 0.5), `${where}: the ${t.what} button is ${t.height.toFixed(1)}px high, not 44px`);
          if (t.what !== 'header-language')
            check(near(t.width, 44, 0.5), `${where}: the ${t.what} button is ${t.width.toFixed(1)}px wide, not 44px`);
        });
        const gaps = o.tools.slice(1).map((t, i) => t.left - o.tools[i].right);
        check(
          gaps.every((g) => near(g, gaps[0])),
          `${where}: the gaps between the tools are ${gaps.map((g) => g.toFixed(1)).join(' and ')}px, not equal`,
        );
        if (o.buttons.length && o.tools.length)
          check(
            o.tools[0].top >= o.buttons[o.buttons.length - 1].bottom,
            `${where}: the primary is not on top of the tools row (the actions end at y=${o.buttons[o.buttons.length - 1].bottom.toFixed(0)}, tools start at y=${o.tools[0].top.toFixed(0)})`,
          );

        // a switch in the panel keeps the menu open
        await tap(page, '.ef-site-header__panel [data-slot="theme-toggle"]');
        await page.waitForTimeout(150);
        const afterToggle = await page.evaluate(() =>
          document.querySelector('.ef-site-header__menu').getAttribute('aria-expanded'),
        );
        check(afterToggle === 'true', `${where}: the theme button in the panel closed the menu`);
        await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);

        // every way to close it
        const closers = {
          Escape: () => page.keyboard.press('Escape'),
          'the close button': () => tap(page, '.ef-site-header__menu'),
          'the scrim': async () => {
            const m = await page.evaluate(measure);
            await page.touchscreen.tap(m.hit.x, m.hit.y);
          },
          'a link': () => tap(page, '.ef-site-header__panel-nav a:nth-child(2)'),
          'the call to action': () => tap(page, '.ef-site-header__panel-actions .ef-btn'),
          'the language button': () => tap(page, '.ef-site-header__panel [data-slot="header-language"]'),
          GitHub: () => tap(page, '.ef-site-header__panel .ef-header-tools__github'),
        };
        for (const [name, close] of Object.entries(closers)) {
          const before = await page.evaluate(measure);
          if (before.expanded !== 'true') {
            await tap(page, '.ef-site-header__menu');
            await page.waitForTimeout(200);
          }
          await close();
          await page.waitForTimeout(250);
          const c = await page.evaluate(measure);
          check(
            c.expanded === 'false' && !c.panelOpen && !c.panelShown && !c.scrimShown,
            `${where}: after ${name}, expanded=${c.expanded}, panel shown ${c.panelShown}, scrim shown ${c.scrimShown}`,
          );
          check(c.name === 'Menu', `${where}: after ${name}, the button is named "${c.name}"`);
          check(c.focus.onButton, `${where}: after ${name}, focus is on ${c.focus.what}, not the menu button`);
          check(c.htmlOverflow !== 'hidden', `${where}: after ${name}, the page still cannot scroll`);
          // a link to a place on the page may move the page; every other way leaves it where it was
          if (!['a link', 'the call to action', 'the language button', 'GitHub'].includes(name))
            check(c.scrollY === 300, `${where}: after ${name}, the page is at y=${c.scrollY}, was y=300`);
          check(
            c.scrollHeight === closed.scrollHeight,
            `${where}: after ${name}, the document is ${c.scrollHeight}px high, was ${closed.scrollHeight}px`,
          );
        }

        // a window widened with the menu open
        await page.evaluate(() => window.scrollTo(0, 300));
        const wasClosed = await page.evaluate(
          () => document.querySelector('.ef-site-header__menu').getAttribute('aria-expanded') === 'false',
        );
        if (wasClosed) await tap(page, '.ef-site-header__menu');
        await page.waitForTimeout(200);
        await page.setViewportSize({ width: 1280, height: 760 });
        await page.waitForTimeout(250);
        const wide = await page.evaluate(measure);
        check(
          wide.expanded === 'false' && !wide.panelShown && !wide.scrimShown,
          `${where}: widened to 1280px with the menu open, expanded=${wide.expanded}, panel ${wide.panelShown}, scrim ${wide.scrimShown}`,
        );
        check(wide.htmlOverflow !== 'hidden', `${where}: widened to 1280px, the page cannot scroll`);
        await page.setViewportSize({ width, height: 760 });
        await page.waitForTimeout(250);
        const back = await page.evaluate(measure);
        check(back.expanded === 'false' && !back.panelShown, `${where}: narrowed again, the menu came back open`);
        check(problems.length === 0, `${where}: ${problems.join('; ')}`);
        await ctx.close();
      }

  // desktop: the bar is one row and the phone menu does not exist
  for (const mode of ['react', 'plain'])
    for (const theme of ['light', 'dark']) {
      const where = `${mode}, 1280px ${theme}`;
      const { ctx, page, problems } = await start(1280, theme, mode);
      const m = await page.evaluate(measure);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${PREFIX}-${mode}-${theme}-1280-closed.png`) });
      check(
        !m.buttonShown && !m.panelShown && !m.scrimShown,
        `${where}: the menu button is ${m.buttonShown}, the panel ${m.panelShown}, the scrim ${m.scrimShown}`,
      );
      const [brand, nav, actions] = m.bar;
      check(
        brand.shown && nav.shown && actions.shown,
        `${where}: the bar shows brand ${brand.shown}, links ${nav.shown}, tools ${actions.shown}`,
      );
      const mid = (r) => (r.top + r.bottom) / 2;
      check(
        near(mid(brand), mid(nav), 2) && near(mid(brand), mid(actions), 2),
        `${where}: the bar is not one row (centres ${[brand, nav, actions].map((r) => mid(r).toFixed(0)).join(', ')})`,
      );
      check(m.htmlOverflow !== 'hidden', `${where}: the page cannot scroll`);
      // The current desktop link takes the header standard's corner, --radius-md (16px), through --ef-site-header-link-radius.
      const corner = await page.evaluate(
        () =>
          getComputedStyle(document.querySelector('.ef-site-header__nav [aria-current="page"]')).borderTopLeftRadius,
      );
      check(corner === '16px', `${where}: the current link has a ${corner} corner, expected 16px (--radius-md)`);
      check(problems.length === 0, `${where}: ${problems.join('; ')}`);
      await ctx.close();
    }

  // something above the bar (a banner): the panel is sized from the bar's real bottom edge, and a tall panel can be scrolled to its end
  for (const mode of ['react', 'plain']) {
    const where = `${mode}, 360x375, a banner above the bar`;
    const { ctx, page, problems } = await start(360, 'light', mode, { height: 375, banner: true });
    await tap(page, '.ef-site-header__menu');
    await page.waitForTimeout(250);
    const m = await page.evaluate(measure);
    check(m.header.top >= 39, `${where}: the bar is at y=${m.header.top.toFixed(0)}, the banner is not above it`);
    check(
      m.panelRect.bottom <= m.vh + 0.5,
      `${where}: the panel ends at y=${m.panelRect.bottom.toFixed(0)}, below the window (${m.vh}px)`,
    );
    check(
      m.panelScroll.scrollHeight > m.panelScroll.clientHeight,
      `${where}: the panel (${m.panelScroll.scrollHeight}px of content) does not scroll in a window this small`,
    );
    const last = await page.evaluate(() => {
      const panel = document.querySelector('.ef-site-header__panel');
      panel.scrollTop = panel.scrollHeight;
      const tools = [...panel.querySelectorAll('.ef-header-tools > *')];
      return { bottom: tools[tools.length - 1].getBoundingClientRect().bottom, vh: innerHeight };
    });
    check(
      last.bottom <= last.vh + 0.5,
      `${where}: scrolled to its end the last tool is at y=${last.bottom.toFixed(0)}, below the window (${last.vh}px)`,
    );
    check(problems.length === 0, `${where}: ${problems.join('; ')}`);
    await ctx.close();
  }

  // a narrowed desktop window with a scrollbar that takes room: the page behind does not shift when the menu opens and locks the scroll.
  // Only where the system draws classic scrollbars (Linux, as in CI); a Mac with overlay scrollbars skips it, and the run says so.
  const classic = await chromium.launch(launchOptions({ ignoreDefaultArgs: ['--hide-scrollbars'] }));
  for (const mode of ['react', 'plain']) {
    const where = `${mode}, 700px desktop window with scrollbars`;
    const { ctx, page, problems } = await start(700, 'light', mode, { touch: false, from: classic });
    const before = await page.evaluate(measure);
    if (before.clientWidth === before.vw) {
      skipped.push(`${where}: this system draws overlay scrollbars, so the scrollbar gutter is not measured`);
      await ctx.close();
      continue;
    }
    await tap(page, '.ef-site-header__menu', { touch: false });
    await page.waitForTimeout(250);
    const after = await page.evaluate(measure);
    check(
      after.pageWidth === before.pageWidth,
      `${where}: the page width went from ${before.pageWidth}px to ${after.pageWidth}px when the menu opened`,
    );
    check(
      after.layoutLeft === before.layoutLeft,
      `${where}: the heading moved from x=${before.layoutLeft} to x=${after.layoutLeft}`,
    );
    check(problems.length === 0, `${where}: ${problems.join('; ')}`);
    await ctx.close();
  }
  await classic.close();

  // One left and one right edge for the bar and the open menu, at every fold. A site sets its gutter and its maximum width on
  // .ef-site-header: 40px at 1080px, and a maximum narrower than the window, which centres the bar's content.
  const FOLDS = [859, 868, 872, 899, 911, 1080];
  const EDGES = [
    ...FOLDS.flatMap((fold) => [320, 390, fold].map((width) => ({ fold, width }))),
    { fold: 1080, width: 1080, siteCss: '.ef-site-header{--ef-site-header-gutter:40px}' },
    { fold: 1080, width: 1080, siteCss: '.ef-site-header{--ef-site-header-gutter:24px;--ef-site-header-max:800px}' },
    { fold: 859, width: 390, siteCss: '.ef-site-header{--ef-site-header-gutter:24px}' },
  ];
  for (const mode of ['react', 'plain'])
    for (const { fold, width, siteCss } of EDGES) {
      const where = `${mode}, fold ${fold}, ${width}px${siteCss ? `, ${siteCss}` : ''}`;
      const { ctx, page, problems } = await start(width, 'light', mode, { fold, siteCss });
      await page.locator('.ef-site-header__menu').focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      const o = await page.evaluate(measure);
      check(o.panelShown && o.links.length === 3, `${where}: the menu did not open with its three rows`);
      const [start0, end0] = [o.brandRect.left, o.buttonRect.right];
      const starts = [...o.links.map((l) => ['a row', l]), ...o.buttons.map((b) => [`"${b.text}"`, b])];
      for (const [what, r] of starts) {
        check(
          near(r.left, start0, 0.5),
          `${where}: ${what} starts at x=${r.left.toFixed(1)}, the brand at ${start0.toFixed(1)}`,
        );
        check(
          near(r.right, end0, 0.5),
          `${where}: ${what} ends at x=${r.right.toFixed(1)}, the menu button at ${end0.toFixed(1)}`,
        );
      }
      check(
        near(o.tools[0]?.left ?? -1, start0, 0.5),
        `${where}: the tools start at x=${o.tools[0]?.left.toFixed(1)}, the brand at ${start0.toFixed(1)}`,
      );
      for (let row = 1; row <= o.links.length; row += 1) {
        const room = await page.evaluate(ringRoom);
        check(room.row && room.spread > 0, `${where}: row ${row} has no focus ring to measure`);
        for (const side of ['left', 'right', 'top', 'bottom'])
          check(
            room[side] >= 2,
            `${where}: the ring of row ${row} is ${room[side].toFixed(1)}px inside the panel's ${side} edge, expected at least 2`,
          );
        await page.keyboard.press('Tab');
      }
      check(problems.length === 0, `${where}: ${problems.join('; ')}`);
      await ctx.close();
    }

  // Header standard line 45 against a hostile site stylesheet: the tools stay one row of 44px boxes.
  for (const mode of ['react', 'plain'])
    for (const width of [320, 390]) {
      const where = `${mode}, ${width}px, hostile site stylesheet`;
      const { ctx, page, problems } = await start(width, 'light', mode, { hostile: true });
      await tap(page, '.ef-site-header__menu');
      await page.waitForTimeout(150);
      const o = await page.evaluate(measure);
      const innerW = o.panelRect.width - o.panelPad.left - o.panelPad.right;
      check(
        JSON.stringify(o.tools.map((t) => t.what)) === JSON.stringify(['header-language', 'theme-toggle', 'github']),
        `${where}: the tools in the panel are ${JSON.stringify(o.tools.map((t) => t.what))}`,
      );
      o.tools.forEach((t) => {
        check(
          near(t.top, o.tools[0].top, 1),
          `${where}: the ${t.what} button is not on the tools' row (top ${t.top.toFixed(0)})`,
        );
        check(near(t.height, 44, 0.5), `${where}: the ${t.what} button is ${t.height.toFixed(1)}px high, not 44px`);
        check(
          t.width < innerW / 2,
          `${where}: the ${t.what} button is ${t.width.toFixed(0)}px wide, a row and not a box`,
        );
        if (t.what !== 'header-language')
          check(near(t.width, 44, 0.5), `${where}: the ${t.what} button is ${t.width.toFixed(1)}px wide, not 44px`);
      });
      check(problems.length === 0, `${where}: ${problems.join('; ')}`);
      await ctx.close();
    }

  // The shared phone-menu check passes SiteHeader at 320 and 390px (the sample's GitHub is #github, so GitHub is not required).
  for (const mode of ['react', 'plain'])
    for (const width of [320, 390]) {
      const where = `${mode}, ${width}px, shared phone-menu check`;
      const { ctx, page } = await start(width, 'light', mode);
      const found = await checkPhoneMenu(page, { github: false });
      check(found.length === 0, `${where}: it fails SiteHeader: ${found.join('; ')}`);
      await ctx.close();
    }
  // ...and fails a menu that breaks line 45: the language as a hreflang row, the theme as a full-width row, no GitHub.
  {
    const { ctx, page } = await start(390, 'light', 'react');
    await page.evaluate(() => {
      document.body.innerHTML = `<header><button type="button" aria-expanded="false" aria-controls="p" style="width:44px;height:44px">Menu</button>
<div id="p" hidden style="display:flex;flex-direction:column;padding:8px 24px">
<a href="/docs" style="display:block;min-height:52px">Docs</a>
<a href="/id" hreflang="id" style="display:block;min-height:52px">Bahasa Indonesia</a>
<a href="/download" style="display:block;min-height:44px">Download</a>
<button type="button" style="display:block;width:100%;min-height:44px">Switch to dark theme</button></div></header>`;
      const b = document.querySelector('button');
      b.addEventListener('click', () => {
        b.setAttribute('aria-expanded', 'true');
        document.getElementById('p').hidden = false;
      });
    });
    const found = await checkPhoneMenu(page, { github: true });
    const has = (re) => found.some((f) => re.test(f));
    check(has(/hreflang/), `shared phone-menu check: it does not fail a hreflang link row (${found.join('; ')})`);
    check(has(/theme is a boxed tool/), `shared phone-menu check: it does not fail a full-width theme row`);
    check(has(/boxed tools/), `shared phone-menu check: it does not fail a menu with no row of boxed tools`);
    check(has(/GitHub/), `shared phone-menu check: it does not fail a missing GitHub with --github required`);
    await ctx.close();
  }

  // Motion: the fades, and the state that does not wait for them.
  for (const mode of ['react', 'plain'])
    for (const motion of ['reduce', 'no-preference']) {
      const where = `${mode}, 390px, ${motion}`;
      const { ctx, page } = await start(390, 'light', mode, { reducedMotion: motion });
      const { state, fades } = await page.evaluate(openAndReadFades);
      check(
        state.expanded === 'true' && state.focusInPanel,
        `${where}: as the menu opens, aria-expanded is ${state.expanded} and focus is ${state.focusInPanel ? '' : 'not '}in the panel; both change at once`,
      );
      const still = motion === 'reduce';
      const expected = {
        panel: { what: still ? '' : 'ef-site-header-in 250ms', from: still ? 1 : 0, to: 1 },
        scrim: { what: still ? '' : 'ef-site-header-in 250ms', from: still ? 1 : 0, to: 1 },
        menu: { what: still ? '' : 'opacity 120ms', from: still ? 0 : 1, to: 0 },
        x: { what: still ? '' : 'opacity 120ms', from: still ? 1 : 0, to: 1 },
      };
      for (const [part, want] of Object.entries(expected))
        check(
          JSON.stringify(fades[part]) === JSON.stringify(want),
          `${where}: ${part} fades ${JSON.stringify(fades[part])}, expected ${JSON.stringify(want)}`,
        );
      await ctx.close();
    }

  // Links that leave the site, read by the check each site runs.
  {
    const where = 'links that leave the site';
    const { ctx, page, problems } = await start(1280, 'light', 'react');
    await page.evaluate(() => {
      const C = window.EfolusiDesignSystem_4ffc3d;
      const h = React.createElement;
      const outside = 'https://github.com/efolusi/meridian';
      const box = document.body.appendChild(document.createElement('div'));
      ReactDOM.flushSync(() =>
        ReactDOM.createRoot(box).render(
          h(
            React.Fragment,
            null,
            h(C.SiteHeader, {
              brand: 'Outside',
              links: [{ label: 'Docs', href: outside, offsite: 'GitHub' }],
              tools: { github: outside, primary: { label: 'Download', href: outside } },
            }),
            h(C.Link, { href: outside }, 'Source'),
            h(C.Link, { href: `${location.origin}/docs`, id: 'own' }, 'Own host'),
            h(C.Link, { href: 'mailto:hello@site.example' }, 'Mail'),
            h(
              C.Button,
              { asChild: true },
              h(C.Link, { variant: 'plain', href: outside, id: 'button' }, 'View on GitHub'),
            ),
            h(C.SiteFooter, { columns: [{ heading: 'More', links: [{ label: 'Status', href: outside }] }] }),
          ),
        ),
      );
    });
    const hosts = ['meridian.test'];
    const links = await page.evaluate(readLinks);
    const outside = links.filter((l) => l.href.startsWith('https://github.com'));
    // the Docs link, GitHub and Download in the bar and in the menu, the Link, the Button and the footer's Status
    check(outside.length === 9, `${where}: ${outside.length} outside links were read, expected 9`);
    const found = judgeLinks(links, { hosts });
    check(found.length === 0, `${where}: ${found.join('; ')}`);
    const own = await page.evaluate(() => document.getElementById('own').target);
    check(own === '', `${where}: a full address on the page's own host has target="${own}"`);
    const button = await page.evaluate(() => {
      const a = document.getElementById('button');
      const words = a.querySelector('.ef-new-tab').getBoundingClientRect();
      return { look: a.className, words: [words.width, words.height] };
    });
    check(
      /\bef-btn\b/.test(button.look) && !/\bef-link\b/.test(button.look),
      `${where}: the Button link has the classes "${button.look}"`,
    );
    check(
      button.words.every((n) => n <= 1),
      `${where}: the spoken words take ${button.words.join(' by ')}px on screen`,
    );
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('beforeend', '<a href="https://github.com/efolusi">By hand</a>');
    });
    const byHand = judgeLinks(await page.evaluate(readLinks), { hosts });
    check(
      byHand.length === 1 && byHand[0].includes('By hand'),
      `${where}: a link written by hand gives ${JSON.stringify(byHand)}`,
    );
    check(problems.length === 0, `${where}: ${problems.join('; ')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(`site header menu: ${failures.length} of ${checked} checks FAILED in Chromium`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
for (const note of skipped) console.log(`note: skipped, ${note}`);
console.log(`site header menu: ${checked} checks passed in Chromium`);
