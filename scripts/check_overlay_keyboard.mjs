// Real Chromium: Dialog, Drawer and Popover open from the keyboard, take or route focus, answer Tab and Escape, give focus back,
// and (Dialog, Drawer) lock the page scroll while open and release it on close.
// MD153: overlays were tested in jsdom only, and jsdom has no layout, so it hid the MD96 and MD144 faults (a panel that is
// still hidden when focus is sent to it, so focus stays on the trigger). This walks each overlay in a real browser,
// reads document.activeElement after every key, and scrolls the page with the mouse wheel to prove the lock.
// DropdownMenu, ContextMenu and Menubar get the same walk in scripts/check_menu_focus.mjs (their keys are the arrow keys).
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser; OVERLAY=dialog|drawer|popover runs one.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';

// The page is 3000px tall so the wheel has somewhere to go; "after" is the next stop in the page after the trigger.
const page0 = (theme, dir) => `<!doctype html><html data-theme="${theme}" dir="${dir}"><head><meta charset="utf-8">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;padding:24px;min-height:3000px;background:var(--surface-page)"><div id="host"></div></body></html>`;

// A modal overlay: the first stop takes focus, Tab runs the stops in order and wraps, Escape closes, focus returns.
// `stops` is the Tab order of the panel (an id, or the accessible name of a control that has no id).
// The render function is sent to the page as text, so it names no variable of this file: the part names arrive as `parts`.
const dialogLike = (kind, parts, stops) => ({
  kind: 'modal',
  panel: `[data-slot=${kind}-content]`,
  stops,
  parts,
  render: ({ h, C, parts }) =>
    h(
      C[parts.root],
      null,
      h(C[parts.trigger], { asChild: true }, h('button', { id: 'trigger', type: 'button' }, 'Open')),
      h(
        C[parts.content],
        null,
        h(C[parts.header], null, h(C[parts.title], null, 'Rename')),
        h(
          'div',
          { style: { padding: '0 24px 16px', display: 'flex', gap: 8 } },
          h('input', { id: 'name', 'aria-label': 'Name' }),
          h('button', { id: 'ok', type: 'button' }, 'Save'),
        ),
        h(
          C[parts.footer],
          null,
          h(C[parts.close], { asChild: true }, h('button', { id: 'cancel', type: 'button' }, 'Cancel')),
        ),
      ),
    ),
});
const OVERLAYS = {
  dialog: dialogLike(
    'dialog',
    {
      root: 'Dialog',
      trigger: 'DialogTrigger',
      content: 'DialogContent',
      header: 'DialogHeader',
      title: 'DialogTitle',
      footer: 'DialogFooter',
      close: 'DialogClose',
    },
    ['name', 'ok', 'cancel', 'Close'],
  ),
  // The Drawer has no corner close button, so its Tab order ends at the footer.
  drawer: dialogLike(
    'drawer',
    {
      root: 'Drawer',
      trigger: 'DrawerTrigger',
      content: 'DrawerContent',
      header: 'DrawerHeader',
      title: 'DrawerTitle',
      footer: 'DrawerFooter',
      close: 'DrawerClose',
    },
    ['name', 'ok', 'cancel'],
  ),
  popover: {
    kind: 'popover',
    panel: '[data-slot=popover-content]',
    render: ({ h, C }) =>
      h(
        'div',
        null,
        h(
          C.Popover,
          null,
          h(C.PopoverTrigger, { asChild: true }, h('button', { id: 'trigger', type: 'button' }, 'Open')),
          h(
            C.PopoverContent,
            null,
            h(C.PopoverTitle, null, 'Share'),
            h('input', { id: 'name', 'aria-label': 'Link' }),
            h('button', { id: 'ok', type: 'button' }, 'Copy'),
          ),
        ),
        h('button', { id: 'after', type: 'button' }, 'After'),
      ),
  },
};
const only = process.env.OVERLAY;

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
try {
  for (const [name, overlay] of Object.entries(OVERLAYS)) {
    if (only && only !== name) continue;
    for (const dir of ['ltr', 'rtl']) {
      for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } });
        const page = await ctx.newPage();
        const problems = [];
        page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
        await page.route(`${ORIGIN}/**`, async (route) => {
          const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
          if (pathname === '/')
            return route.fulfill({ status: 200, contentType: 'text/html', body: page0(theme, dir) });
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
        assert.deepEqual(
          await page.evaluate(() => window.EfolusiDesignSystem_4ffc3d.__errors),
          [],
          'the bundle must load clean',
        );
        await page.evaluate(
          ({ render, parts }) => {
            const C = window.EfolusiDesignSystem_4ffc3d,
              h = React.createElement;
            ReactDOM.flushSync(() =>
              ReactDOM.createRoot(document.getElementById('host')).render(window.eval(`(${render})`)({ h, C, parts })),
            );
          },
          { render: overlay.render.toString(), parts: overlay.parts ?? null },
        );
        const where = `${name} ${dir} ${theme}`;
        // who has focus: its id, or its accessible name when it has no id
        const active = () =>
          page.evaluate(() => {
            const a = document.activeElement;
            return a && (a.id || a.getAttribute('aria-label') || (a.textContent || '').trim());
          });
        const expectActive = async (want, why) => {
          await page
            .waitForFunction(
              (w) => {
                const a = document.activeElement;
                return a && (a.id || a.getAttribute('aria-label') || (a.textContent || '').trim()) === w;
              },
              want,
              { timeout: 2000 },
            )
            .catch(() => {});
          assert.equal(await active(), want, `${where}: ${why}`);
        };
        const scrollY = () => page.evaluate(() => window.scrollY);
        const openFromKeyboard = async () => {
          await page.focus('#trigger');
          await page.keyboard.press('Enter');
          await page.waitForSelector(overlay.panel, { state: 'visible' });
        };
        const closed = async (why) => {
          await page.waitForSelector(overlay.panel, { state: 'detached' });
          assert.equal(await active(), 'trigger', `${where}: ${why}`);
        };

        if (overlay.kind === 'modal') {
          // 1. Open from the keyboard: the page does not scroll, focus is inside the panel on its first stop.
          await openFromKeyboard();
          await expectActive(
            overlay.stops[0],
            `Enter on the trigger opens the panel and focus moves to its first stop (${overlay.stops[0]}), not left on the trigger`,
          );
          assert.equal(
            await page.evaluate((sel) => document.querySelector(sel).contains(document.activeElement), overlay.panel),
            true,
            `${where}: focus is inside the panel`,
          );
          ok(2);

          // 2. Scroll lock: the body is locked, and a wheel over the page does not move it. A wheel scrolls it again after close (the control).
          assert.equal(
            await page.evaluate(() => document.body.style.overflow),
            'hidden',
            `${where}: the page scroll is locked while the panel is open`,
          );
          await page.mouse.move(450, 300);
          await page.mouse.wheel(0, 600);
          await page.waitForTimeout(300);
          assert.equal(
            await scrollY(),
            0,
            `${where}: the wheel does not scroll the page behind the open panel (scrollY ${await scrollY()})`,
          );
          ok(2);

          // 3. Tab runs the stops in order and wraps inside the panel; Shift+Tab from the first stop goes to the last.
          for (const stop of overlay.stops.slice(1)) {
            await page.keyboard.press('Tab');
            await expectActive(stop, `Tab moves to ${stop}`);
          }
          await page.keyboard.press('Tab');
          await expectActive(
            overlay.stops[0],
            `Tab from the last stop wraps to the first (${overlay.stops[0]}), it does not leave the panel`,
          );
          await page.keyboard.press('Shift+Tab');
          await expectActive(
            overlay.stops[overlay.stops.length - 1],
            `Shift+Tab from the first stop wraps to the last (${overlay.stops[overlay.stops.length - 1]})`,
          );
          ok(overlay.stops.length + 1);

          // 4. ArrowDown is not a key of a dialog: it must neither close the panel nor move focus out of it.
          await page.keyboard.press('ArrowDown');
          assert.equal(
            await page.evaluate(
              (sel) => !!document.querySelector(sel) && document.querySelector(sel).contains(document.activeElement),
              overlay.panel,
            ),
            true,
            `${where}: ArrowDown keeps focus inside the open panel`,
          );
          ok();

          // 5. Escape closes the panel and gives focus back to the trigger; the page scrolls again.
          await page.keyboard.press('Escape');
          await closed('Escape closes the panel and returns focus to the trigger');
          assert.equal(
            await page.evaluate(() => document.body.style.overflow),
            '',
            `${where}: the page scroll lock is released on close`,
          );
          await page.mouse.wheel(0, 600);
          await page.waitForFunction(() => window.scrollY > 0, null, { timeout: 2000 }).catch(() => {});
          assert.ok(
            (await scrollY()) > 0,
            `${where}: the wheel scrolls the page again after close (scrollY ${await scrollY()}); without this the lock check above proves nothing`,
          );
          ok(3);
        } else {
          // Popover: focus stays on the trigger when it opens; Tab from the trigger enters the panel, in order; Escape closes and returns focus.
          await openFromKeyboard();
          assert.equal(
            await page.getAttribute('#trigger', 'aria-expanded'),
            'true',
            `${where}: Enter on the trigger opens the popover (aria-expanded)`,
          );
          ok();
          await page.keyboard.press('Tab');
          await expectActive('name', 'Tab from the trigger enters the popover on its first stop');
          await page.keyboard.press('Tab');
          await expectActive('ok', 'Tab moves to the next stop in the popover');
          await page.keyboard.press('Shift+Tab');
          await expectActive('name', 'Shift+Tab moves back inside the popover');
          await page.keyboard.press('Shift+Tab');
          await expectActive('trigger', 'Shift+Tab from the first stop returns to the trigger');
          await page.keyboard.press('Tab');
          await expectActive('name', 'Tab from the trigger enters the popover again');
          ok(5);

          // ArrowDown is not a key of a popover: it must neither close it nor move focus out of it.
          await page.keyboard.press('ArrowDown');
          assert.equal(
            await page.evaluate(
              (sel) => !!document.querySelector(sel) && document.querySelector(sel).contains(document.activeElement),
              overlay.panel,
            ),
            true,
            `${where}: ArrowDown keeps focus inside the open popover`,
          );
          ok();

          // Escape from inside the panel closes it and returns focus to the trigger.
          await page.keyboard.press('Escape');
          await closed('Escape closes the popover and returns focus to the trigger');
          assert.equal(
            await page.getAttribute('#trigger', 'aria-expanded'),
            'false',
            `${where}: aria-expanded is false after Escape`,
          );
          ok(2);

          // Tab past the last stop closes the popover and continues after the trigger.
          await openFromKeyboard();
          await page.keyboard.press('Tab');
          await page.keyboard.press('Tab');
          await expectActive('ok', 'the second Tab reaches the last stop');
          await page.keyboard.press('Tab');
          await expectActive('after', 'Tab past the last stop continues after the trigger');
          await page.waitForSelector(overlay.panel, { state: 'detached' });
          ok(2);
        }

        assert.deepEqual(problems, [], `${where}: no page errors`);
        await ctx.close();
      }
    }
  }
  console.log(
    `overlay keyboard: ${checked} checks passed in a real browser (open from the keyboard, focus enters, Tab order and wrap, Escape closes and returns focus, scroll lock on Dialog and Drawer; LTR and RTL, light and dark)`,
  );
} finally {
  await browser.close();
}
