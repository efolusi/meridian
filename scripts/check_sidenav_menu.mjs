// Real Chromium: the SideNav account menu (MD217). jsdom has no layout, so the width and the look of the choice rows are measured here.
//   - the menu is as wide as its longest row, at least as wide as the account card, never under 208px, never wider than the viewport minus 16px,
//     and stays inside the viewport at 1280px and at 320px, in English and with long Indonesian labels, light and dark;
//   - today's menu (no `account.items`) is no longer 128px wide;
//   - a choice row has no ground at hover; the chosen pill is semibold and lifted, the other is not;
//   - from the keyboard: the arrows walk the pills in order, Space picks and the menu stays open, Escape closes and gives focus back to the card.
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// SHOTS=<dir> also saves one PNG per case. Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';

const page0 = (theme) => `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page)"><div id="host"></div></body></html>`;

// The rail with the rows of the picture; `lang` switches every label to Indonesian (the long-label case). `legacy` passes today's props only.
const render = ({ lang, legacy }) => {
  const C = window.EfolusiDesignSystem_4ffc3d,
    h = React.createElement;
  const id = lang === 'id';
  const T = id
    ? {
        language: 'Bahasa',
        help: 'Bantuan',
        terms: 'Ketentuan platform',
        privacy: 'Pemberitahuan privasi',
        admin: 'Konsol admin',
        overview: 'Ringkasan',
        settings: 'Pengaturan',
      }
    : {
        language: 'Language',
        help: 'Help',
        terms: 'Platform terms',
        privacy: 'Privacy notice',
        admin: 'Admin console',
        overview: 'Overview',
        settings: 'Settings',
      };
  const email = 'ayu.lestari.wulandari@example.test';
  const items = [
    { kind: 'text', label: email },
    { kind: 'theme' },
    {
      kind: 'choice',
      id: 'language',
      label: T.language,
      icon: 'globe',
      value: lang,
      onChange: () => {},
      options: [
        { value: 'id', label: 'Indonesia', lang: 'id' },
        { value: 'en', label: 'English', lang: 'en' },
      ],
    },
    { kind: 'divider' },
    { kind: 'link', id: 'help', label: T.help, icon: 'life-buoy', href: 'https://meridian.example/help' },
    {
      kind: 'link',
      id: 'terms',
      label: T.terms,
      icon: 'file-text',
      href: 'https://meridian.example/terms',
      external: true,
    },
    {
      kind: 'link',
      id: 'privacy',
      label: T.privacy,
      icon: 'shield-check',
      href: 'https://meridian.example/privacy',
      external: true,
    },
    { kind: 'divider' },
  ];
  const App = () => {
    const [v, setV] = React.useState('settings');
    return h(
      'div',
      { style: { display: 'flex', height: '100vh' } },
      h(C.SideNav, {
        storageKey: null,
        brand: 'Meridian',
        lang,
        value: v,
        onChange: setV,
        onSignOut: () => {},
        account: { name: 'Ayu Lestari Wulandari', email, ...(legacy ? {} : { items }) },
        menuItems: [{ id: 'admin', label: T.admin, icon: 'layout-dashboard', onSelect: () => {} }],
        groups: [
          {
            items: [
              { id: 'home', label: T.overview, icon: 'house' },
              { id: 'settings', label: T.settings, icon: 'settings' },
            ],
          },
        ],
      }),
    );
  };
  ReactDOM.flushSync(() => ReactDOM.createRoot(document.getElementById('host')).render(h(App)));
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
  for (const width of [1280, 320]) {
    for (const theme of ['light', 'dark']) {
      for (const lang of ['en', 'id']) {
        for (const legacy of [false, true]) {
          if (legacy && (lang === 'id' || width === 320)) continue;
          const where = `${width}px ${theme} ${lang}${legacy ? ' (today’s props)' : ''}`;
          const ctx = await browser.newContext({ viewport: { width, height: 760 }, reducedMotion: 'reduce' });
          const page = await ctx.newPage();
          const problems = [];
          page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
          await page.route(`${ORIGIN}/**`, async (route) => {
            const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
            if (pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: page0(theme) });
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
            args: { lang, legacy },
          });
          const card = page.locator('[data-slot="account-card"]');
          await card.focus();
          await page.keyboard.press('Enter');
          await page.waitForSelector('[role=menu]', { state: 'visible' });
          await page
            .waitForFunction(() => document.activeElement?.getAttribute('role')?.startsWith('menuitem'), null, {
              timeout: 2000,
            })
            .catch(() => {});

          if (SHOTS) {
            await page.waitForTimeout(250);
            await page.screenshot({
              path: path.join(SHOTS, `after-${legacy ? 'today-' : ''}${theme}-${lang}-${width}.png`),
            });
          }

          // 1. The width.
          const m = await page.evaluate(() => {
            const r = (el) => el.getBoundingClientRect();
            const menu = document.querySelector('[role=menu]'),
              c = document.querySelector('[data-slot="account-card"]');
            const mr = r(menu);
            const overflowing = [...menu.querySelectorAll('[role^=menuitem],.ef-sidenav__choice')]
              .filter((el) => r(el).right > mr.right + 0.5)
              .map((el) => el.textContent.trim());
            const pillsOut = [...menu.querySelectorAll('.ef-sidenav__option')]
              .filter((el) => r(el).right > mr.right || r(el).left < mr.left)
              .map((el) => el.textContent);
            return {
              width: mr.width,
              left: mr.left,
              right: mr.right,
              card: r(c).width,
              vw: innerWidth,
              overflowing,
              pillsOut,
              scrollX: document.documentElement.scrollWidth - innerWidth,
            };
          });
          assert.ok(m.width >= 208 - 0.5, `${where}: the menu is ${m.width}px wide, under the 208px floor`);
          assert.ok(
            m.width >= m.card - 0.5,
            `${where}: the menu (${m.width}px) is narrower than the account card (${m.card}px)`,
          );
          assert.ok(
            m.width <= m.vw - 16 + 0.5,
            `${where}: the menu (${m.width}px) is wider than the viewport minus 16px`,
          );
          assert.ok(
            m.left >= 0 && m.right <= m.vw,
            `${where}: the menu leaves the viewport (${m.left} to ${m.right} of ${m.vw})`,
          );
          assert.deepEqual(m.pillsOut, [], `${where}: a pill leaves the menu`);
          assert.equal(m.scrollX, 0, `${where}: the page scrolls sideways by ${m.scrollX}px`);
          ok(6);
          if (legacy) {
            assert.ok(m.width > 128, `${where}: today's menu is still 128px wide`);
            ok();
          } else {
            // 2. The choice row has no ground; the chosen pill is lifted and semibold.
            const row = page.locator('.ef-sidenav__choice').first();
            await row.hover();
            const rowBg = await row.evaluate((el) => getComputedStyle(el).backgroundColor);
            assert.match(
              rowBg,
              /rgba\(0, 0, 0, 0\)|transparent/,
              `${where}: the Theme row has a ground at hover (${rowBg})`,
            );
            const pills = await page.evaluate(() =>
              [...document.querySelectorAll('.ef-sidenav__choice')].map((row) =>
                [...row.querySelectorAll('.ef-sidenav__option')].map((p) => {
                  const cs = getComputedStyle(p);
                  return {
                    text: p.textContent,
                    on: p.getAttribute('aria-checked') === 'true',
                    weight: Number(cs.fontWeight),
                    shadow: cs.boxShadow,
                    bg: cs.backgroundColor,
                  };
                }),
              ),
            );
            for (const row of pills) {
              const on = row.find((p) => p.on),
                off = row.find((p) => !p.on);
              assert.ok(
                on.weight >= 600 && off.weight < 600,
                `${where}: the chosen pill ${on.text} is ${on.weight}, the other ${off.weight}`,
              );
              assert.notEqual(on.shadow, 'none', `${where}: the chosen pill ${on.text} is not lifted`);
              assert.notEqual(on.bg, off.bg, `${where}: the chosen pill has the same ground as the other`);
            }
            ok(4);

            // 3. The keyboard: the pills in order, Space picks and the menu stays open.
            const names = [];
            await page.evaluate(() => document.querySelector('[role=menu] [role=menuitemradio]').focus());
            for (let i = 0; i < 4; i += 1) {
              names.push(await page.evaluate(() => document.activeElement.textContent.trim()));
              await page.keyboard.press('ArrowDown');
            }
            assert.deepEqual(
              names,
              [...(lang === 'id' ? ['Terang', 'Gelap'] : ['Light', 'Dark']), 'Indonesia', 'English'],
              `${where}: the arrows walk the pills in order (${names})`,
            );
            const other = theme === 'light' ? 'dark' : 'light';
            await page.evaluate(
              (t) =>
                [...document.querySelectorAll('[role=menu] [role=menuitemradio]')]
                  .find((el) => el.closest('.ef-sidenav__choice').textContent.length && el.textContent.trim() === t)
                  ?.focus(),
              other === 'dark' ? (lang === 'id' ? 'Gelap' : 'Dark') : lang === 'id' ? 'Terang' : 'Light',
            );
            await page.keyboard.press('Space');
            await page.waitForFunction((t) => document.documentElement.getAttribute('data-theme') === t, other, {
              timeout: 2000,
            });
            assert.equal(await page.locator('[role=menu]').count(), 1, `${where}: the menu closed after a pick`);
            ok(3);
          }
          // 4. Escape closes the menu and focus returns to the card.
          await page.keyboard.press('Escape');
          await page.waitForSelector('[role=menu]', { state: 'detached' });
          assert.equal(
            await page.evaluate(() => document.activeElement?.getAttribute('data-slot')),
            'account-card',
            `${where}: Escape does not return focus to the card`,
          );
          assert.deepEqual(problems, [], `${where}: ${problems.join('; ')}`);
          ok(2);
          await ctx.close();
        }
      }
    }
  }
  console.log(`sidenav account menu: ${checked} checks passed in Chromium`);
} finally {
  await browser.close();
}
