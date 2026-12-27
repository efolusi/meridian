// Real Chromium: the SideNav account menu (MD217). jsdom has no layout, so the width and the look of the choice rows are measured here.
//   - the menu is as wide as its longest row, at least as wide as the account card, never under 208px, never wider than the viewport minus 16px,
//     and stays inside the viewport at 1280px and at 320px, in English and with long Indonesian labels, light and dark;
//   - today's menu (no `account.items`) is no longer 128px wide;
//   - a choice row has no ground at hover; the chosen pill is semibold and lifted, the other is not;
//   - from the keyboard: Up and Down walk the pills in order, Left and Right move between the pills of one row (MD219), Space picks and the menu stays open, Escape closes and gives focus back to the card.
//   - the theme is really the one the case names (MD217 follow-up: the first pictures called "dark" were light, because the page
//     only carried data-theme="dark" and the SideNav's theme state replaced it with the device's theme on mount). A visitor's theme
//     is set the documented way, before the page runs: the stored choice (localStorage `efolusi-theme`), or the device scheme with no choice.
//     In every case the root carries that theme, the menu panel is painted with that theme's token (and not the other's), the chosen
//     Theme pill is the case's theme, every text is 4.5:1 on its ground and the focus ring is 3:1, light and dark alike;
//   - when the menu opens on a choice row, focus starts on its chosen pill (Dark when Dark is chosen), light and dark;
//   - the same menu opened from the phone drawer's account card (320px) and from the collapsed rail.
// Components come from _ds_bundle.js with React from node_modules, served to the page by a route handler: no server, no network.
// SHOTS=<dir> also saves one PNG per case. Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import { launchOptions } from './chrome_launch.mjs';
import { oklchToRgb } from './oklch.mjs';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const SHOTS = process.env.SHOTS || '';

const page0 = () => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/styles.css">
<script src="/node_modules/react/umd/react.development.js"></script>
<script src="/node_modules/react-dom/umd/react-dom.development.js"></script>
<script src="/_ds_bundle.js"></script></head><body style="margin:0;background:var(--surface-page)"><div id="host"></div></body></html>`;

// The rail with the rows of the picture; `lang` switches every label to Indonesian (the long-label case). `legacy` passes today's props only.
const render = ({ lang, legacy, scene }) => {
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
    const nav = h(C.SideNav, {
      storageKey: null,
      ...(scene === 'collapsed' ? { collapsed: true } : {}),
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
    });
    if (scene === 'drawer')
      return h(
        C.Drawer,
        { open: true, direction: 'left' },
        h(
          C.DrawerContent,
          { style: { width: '100%', maxWidth: '100%', padding: 0 } },
          h(C.DrawerTitle, { style: { position: 'absolute', clip: 'rect(0 0 0 0)' } }, 'Menu'),
          h('div', { style: { height: '100vh', display: 'flex' } }, nav),
        ),
      );
    return h('div', { style: { display: 'flex', height: '100vh' } }, nav);
  };
  ReactDOM.flushSync(() => ReactDOM.createRoot(document.getElementById('host')).render(h(App)));
};

// A rail whose account menu is one choice row of THREE pills, under `dir`. In a row of two, +1 and -1 are the same pill, so only a row of
// three shows which way Left and Right go and that dir=rtl swaps them (MD219).
const renderThree = ({ dir }) => {
  const C = window.EfolusiDesignSystem_4ffc3d,
    h = React.createElement;
  const nav = h(C.SideNav, {
    storageKey: null,
    brand: 'Meridian',
    value: 'home',
    onSignOut: () => {},
    account: {
      name: 'Ayu Lestari',
      email: 'ayu@example.test',
      items: [
        {
          kind: 'choice',
          id: 'density',
          label: 'Density',
          value: 'b',
          options: [
            { value: 'a', label: 'Roomy' },
            { value: 'b', label: 'Normal' },
            { value: 'c', label: 'Tight' },
          ],
        },
      ],
    },
    groups: [{ items: [{ id: 'home', label: 'Overview', icon: 'house' }] }],
  });
  ReactDOM.flushSync(() =>
    ReactDOM.createRoot(document.getElementById('host')).render(
      h(C.DirectionProvider, { dir }, h('div', { style: { display: 'flex', height: '100vh' } }, nav)),
    ),
  );
};

// Runs in the page. Measures the theme the menu really shows: the root attribute, the panel and page grounds against the
// token of the case's theme and of the other theme, every text against the ground behind it, and the focus ring.
const measureTheme = ({ theme, oklchSource }) => {
  const oklchToRgb = window.eval(`(${oklchSource})`);
  const parse = (s) => {
    const ok = oklchToRgb(s);
    if (ok) return [ok.r / 255, ok.g / 255, ok.b / 255, ok.a];
    const m = s.match(/^rgba?\(([^)]+)\)$/) || s.match(/^color\(srgb ([^)]+)\)$/);
    if (!m) throw new Error(`colour not understood: ${s}`);
    const p = m[1]
      .split(/[ ,/]+/)
      .filter(Boolean)
      .map(Number);
    const rgb = s.startsWith('rgb') ? p.slice(0, 3).map((v) => v / 255) : p.slice(0, 3);
    return [...rgb, p.length > 3 ? p[3] : 1];
  };
  const over = (t, b) => {
    const a = t[3] + b[3] * (1 - t[3]);
    return a ? [0, 1, 2].map((i) => (t[i] * t[3] + b[i] * b[3] * (1 - t[3])) / a).concat(a) : [0, 0, 0, 0];
  };
  const lum = ([r, g, b]) => {
    const f = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const x = lum(a),
      y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const ground = (el) => {
    const r = el.getBoundingClientRect();
    const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const i = Math.max(stack.indexOf(el), 0);
    let g = [1, 1, 1, 1];
    for (let k = stack.length - 1; k >= i; k -= 1) {
      const bg = parse(getComputedStyle(stack[k]).backgroundColor);
      if (bg[3] > 0) g = over(bg, g);
    }
    return g;
  };
  // A probe element inside <html data-theme=...>-scoped wrapper reads what a token resolves to in a given theme.
  const resolve = (t, css) => {
    const probe = document.createElement('div');
    probe.setAttribute('data-theme', t);
    probe.style.cssText = `position:fixed;left:0;top:0;width:1px;height:1px;background:${css}`;
    document.body.append(probe);
    const v = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return v;
  };
  const other = theme === 'dark' ? 'light' : 'dark';
  const panelCss = 'color-mix(in srgb,var(--material-tint) calc(var(--material-thick) * 100%),transparent)';
  const menu = document.querySelector('[role=menu]');
  const texts = [
    ...menu.querySelectorAll(
      '.ef-sidenav__menu-text,.ef-dropdown-menu__label,.ef-sidenav__choice-label,.ef-sidenav__option,[role=menuitem]',
    ),
  ]
    .filter((el) => el.textContent.trim() && !el.querySelector('.ef-sidenav__option'))
    .map((el) => {
      const g = ground(el);
      const fg = over(parse(getComputedStyle(el).color), g);
      const on = el.getAttribute('aria-checked') === 'true';
      return {
        name: el.textContent.trim().slice(0, 28),
        kind: el.classList.contains('ef-sidenav__option')
          ? on
            ? 'chosen pill'
            : 'other pill'
          : el.className.split(' ')[0].replace('ef-', ''),
        ratio: ratio(fg, g),
      };
    });
  const choiceRows = [...menu.querySelectorAll('.ef-sidenav__choice')];
  const chosen = choiceRows.map((row) => row.querySelector('[aria-checked=true]')?.textContent.trim());
  let ring = null;
  const f = document.activeElement;
  if (f && f.closest('.ef-sidenav__choice')) {
    const shadow = getComputedStyle(f).boxShadow;
    const layers = [
      ...shadow.matchAll(
        /((?:rgba?|color|oklch)\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px/g,
      ),
    ].map((m) => ({ c: parse(m[1]), spread: Number(m[5]) }));
    const band = layers.sort((a, b) => b.spread - a.spread)[0];
    const g = ground(f.closest('.ef-sidenav__choice'));
    ring = band && { shadow, ratio: ratio(over(band.c, g), g) };
  }
  const chosenPill = menu.querySelector('.ef-sidenav__option[aria-checked=true]');
  const pillEdge = chosenPill && {
    pillGroundVsPanel: ratio(
      over(parse(getComputedStyle(chosenPill).backgroundColor), ground(chosenPill.parentElement)),
      ground(chosenPill.parentElement),
    ),
    borderVsPanel: ratio(parse(getComputedStyle(chosenPill).borderTopColor), ground(chosenPill.parentElement)),
  };
  return {
    rootTheme: document.documentElement.getAttribute('data-theme'),
    panelBg: getComputedStyle(menu).backgroundColor,
    expectedBg: resolve(theme, panelCss),
    otherBg: resolve(other, panelCss),
    pageBg: getComputedStyle(document.body).backgroundColor,
    expectedPage: resolve(theme, 'var(--surface-page)'),
    otherPage: resolve(other, 'var(--surface-page)'),
    texts,
    chosen,
    focused: f && `${f.textContent.trim()} (${f.getAttribute('aria-checked') === 'true' ? 'checked' : 'unchecked'})`,
    ring,
    pillEdge,
  };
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
const ok = (n = 1) => {
  checked += n;
};
// Serves the repo files and the page under ORIGIN, so the bundle loads as it does on the site.
const serve = (page) =>
  page.route(`${ORIGIN}/**`, async (route) => {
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
if (SHOTS) await mkdir(SHOTS, { recursive: true });
try {
  const cases = [];
  for (const width of [1280, 320])
    for (const theme of ['light', 'dark'])
      for (const lang of ['en', 'id'])
        for (const legacy of [false, true]) {
          if (legacy && (lang === 'id' || width === 320)) continue;
          cases.push({ width, theme, lang, legacy, scene: 'rail', how: 'stored' });
        }
  for (const theme of ['light', 'dark']) {
    cases.push({ width: 320, theme, lang: 'en', legacy: false, scene: 'drawer', how: 'stored' });
    cases.push({ width: 1280, theme, lang: 'en', legacy: false, scene: 'collapsed', how: 'stored' });
    cases.push({ width: 1280, theme, lang: 'en', legacy: false, scene: 'rail', how: 'device' });
  }
  for (const { width, theme, lang, legacy, scene, how } of cases) {
    const where = `${scene === 'rail' ? '' : `${scene}, `}${width}px ${theme}${how === 'device' ? ' (device scheme, no stored choice)' : ''} ${lang}${legacy ? ' (today’s props)' : ''}`;
    const ctx = await browser.newContext({
      viewport: { width, height: 760 },
      reducedMotion: 'reduce',
      colorScheme: how === 'device' ? theme : theme === 'dark' ? 'light' : 'dark',
    });
    // The visitor's choice, set the documented way before any page script runs. The device scheme above is the
    // opposite of the case on purpose, so a page that merely follows the device shows the wrong theme and the check fails.
    if (how === 'stored')
      await ctx.addInitScript((t) => {
        try {
          localStorage.setItem('efolusi-theme', t);
        } catch {}
      }, theme);
    const page = await ctx.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    await serve(page);
    await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
    await page.evaluate(({ fn, args }) => window.eval(`(${fn})`)(args), {
      fn: render.toString(),
      args: { lang, legacy, scene },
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
        path: path.join(
          SHOTS,
          `after-${legacy ? 'today-' : ''}${scene === 'rail' ? '' : `${scene}-`}${how === 'device' ? 'device-' : ''}${theme}-${lang}-${width}.png`,
        ),
      });
    }

    // 0. The theme is the one the case names, and it is really painted.
    const look = await page.evaluate(measureTheme, { theme, oklchSource: oklchToRgb.toString() });
    assert.equal(
      look.rootTheme,
      theme,
      `${where}: the page root carries data-theme="${look.rootTheme}", not "${theme}"`,
    );
    assert.equal(
      look.panelBg,
      look.expectedBg,
      `${where}: the menu panel is ${look.panelBg}, the ${theme} token gives ${look.expectedBg}`,
    );
    assert.notEqual(
      look.panelBg,
      look.otherBg,
      `${where}: the menu panel is painted like the other theme (${look.otherBg})`,
    );
    assert.equal(
      look.pageBg,
      look.expectedPage,
      `${where}: the page ground is ${look.pageBg}, the ${theme} token gives ${look.expectedPage}`,
    );
    assert.notEqual(look.pageBg, look.otherPage, `${where}: the page ground is the other theme's (${look.otherPage})`);
    ok(4);
    for (const t of look.texts)
      assert.ok(
        t.ratio >= 4.5,
        `${where}: "${t.name}" (${t.kind}) is ${t.ratio.toFixed(2)}:1 on its ground, under 4.5:1`,
      );
    assert.ok(look.texts.length >= (legacy ? 3 : 9), `${where}: only ${look.texts.length} texts were measured`);
    ok(look.texts.length);
    if (!legacy) {
      const theme_ = theme === 'dark' ? (lang === 'id' ? 'Gelap' : 'Dark') : lang === 'id' ? 'Terang' : 'Light';
      assert.equal(look.chosen[0], theme_, `${where}: the Theme row has ${look.chosen[0]} chosen, not ${theme_}`);
      assert.equal(
        look.chosen[1],
        lang === 'id' ? 'Indonesia' : 'English',
        `${where}: the Language row has ${look.chosen[1]} chosen`,
      );
      assert.ok(
        look.ring && look.ring.ratio >= 3,
        `${where}: the focus ring is ${look.ring?.ratio.toFixed(2)}:1 on its ground, under 3:1 (${look.ring?.shadow})`,
      );
      ok(3);
      // Initial focus: the first row with pills is Theme, so the ring starts on its CHOSEN pill, not on the first one.
      assert.equal(
        look.focused,
        `${theme_} (checked)`,
        `${where}: the menu opened with focus on ${look.focused}, not on the chosen Theme pill ${theme_}`,
      );
      ok();
    }
    if (process.env.LOOK)
      console.log(
        `${where}: ${JSON.stringify({ look: { ...look, texts: look.texts.map((t) => `${t.kind} ${t.name} ${t.ratio.toFixed(2)}`) } })}`,
      );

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
    assert.ok(m.width <= m.vw - 16 + 0.5, `${where}: the menu (${m.width}px) is wider than the viewport minus 16px`);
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
      assert.match(rowBg, /rgba\(0, 0, 0, 0\)|transparent/, `${where}: the Theme row has a ground at hover (${rowBg})`);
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
      // MD219: Left and Right move between the two pills of one row, wrap inside it, pick nothing, and leave the menu open.
      const sideways = async (key) => {
        await page.keyboard.press(key);
        return page.evaluate(() => {
          const el = document.activeElement;
          return {
            text: el.textContent.trim(),
            checked: el.getAttribute('aria-checked'),
          };
        });
      };
      for (const [first, second] of [
        lang === 'id' ? ['Terang', 'Gelap'] : ['Light', 'Dark'],
        ['Indonesia', 'English'],
      ]) {
        await page.evaluate(
          (t) =>
            [...document.querySelectorAll('[role=menu] [role=menuitemradio]')]
              .find((el) => el.textContent.trim() === t)
              .focus(),
          first,
        );
        const before = await page.evaluate(() =>
          [...document.querySelectorAll('[role=menu] [role=menuitemradio]')]
            .map((el) => el.getAttribute('aria-checked'))
            .join(),
        );
        const rowOf = () => page.evaluate(() => document.activeElement.closest('.ef-sidenav__choice')?.textContent);
        const rowBefore = await rowOf();
        const right = await sideways('ArrowRight');
        assert.equal(right.text, second, `${where}: ArrowRight from ${first} goes to ${right.text}, not ${second}`);
        assert.equal((await sideways('ArrowLeft')).text, first, `${where}: ArrowLeft goes back to ${first}`);
        assert.equal(
          (await sideways('ArrowLeft')).text,
          second,
          `${where}: ArrowLeft from ${first} wraps to ${second}`,
        );
        assert.equal(
          (await sideways('ArrowRight')).text,
          first,
          `${where}: ArrowRight from ${second} wraps to ${first}`,
        );
        assert.equal(await rowOf(), rowBefore, `${where}: focus left the row of ${first}`);
        assert.equal(
          await page.evaluate(() =>
            [...document.querySelectorAll('[role=menu] [role=menuitemradio]')]
              .map((el) => el.getAttribute('aria-checked'))
              .join(),
          ),
          before,
          `${where}: an arrow picked a pill`,
        );
        assert.equal(
          await page.locator('[role=menu]').count(),
          1,
          `${where}: the menu closed on ArrowRight or ArrowLeft`,
        );
      }
      ok(2);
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
    if (scene === 'drawer') {
      assert.equal(
        await page.locator('[role=dialog]').count(),
        1,
        `${where}: Escape in the menu closed the drawer too`,
      );
      ok();
    }
    assert.deepEqual(problems, [], `${where}: ${problems.join('; ')}`);
    ok(2);
    await ctx.close();
  }
  // MD219: the direction of Left and Right in a row of three, left to right and under dir=rtl, and the modifier keys left to the browser.
  for (const dir of ['ltr', 'rtl']) {
    const where = `row of three, dir=${dir}`;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    await serve(page);
    await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
    await page.evaluate(({ fn, args }) => window.eval(`(${fn})`)(args), { fn: renderThree.toString(), args: { dir } });
    await page.locator('[data-slot="account-card"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('[role=menu]', { state: 'visible' });
    const focusPill = (t) =>
      page.evaluate(
        (name) =>
          [...document.querySelectorAll('[role=menu] [role=menuitemradio]')]
            .find((el) => el.textContent.trim() === name)
            .focus(),
        t,
      );
    const now = () => page.evaluate(() => document.activeElement.textContent.trim());
    const checkedNow = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[role=menu] [role=menuitemradio]')]
          .map((el) => el.getAttribute('aria-checked'))
          .join(),
      );
    const pillsOnly = () =>
      page.evaluate(() => document.activeElement.closest('[role=group]')?.getAttribute('aria-labelledby') != null);
    const forward = dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft';
    const back = dir === 'ltr' ? 'ArrowLeft' : 'ArrowRight';
    const before = await checkedNow();
    await focusPill('Roomy');
    for (const [key, expected] of [
      [forward, 'Normal'],
      [forward, 'Tight'],
      [forward, 'Roomy'],
      [back, 'Tight'],
      [back, 'Normal'],
    ]) {
      await page.keyboard.press(key);
      assert.equal(await now(), expected, `${where}: ${key} goes to ${await now()}, not ${expected}`);
      assert.ok(await pillsOnly(), `${where}: focus left the row on ${key}`);
    }
    // Ctrl and Shift with an arrow are the browser's; focus stays on the pill (Alt and Meta are history keys in a browser).
    for (const key of ['Control+ArrowRight', 'Control+ArrowLeft', 'Shift+ArrowRight', 'Shift+ArrowLeft']) {
      await page.keyboard.press(key);
      assert.equal(await now(), 'Normal', `${where}: ${key} moved focus to ${await now()}`);
    }
    assert.equal(await checkedNow(), before, `${where}: an arrow picked a pill`);
    assert.equal(await page.locator('[role=menu]').count(), 1, `${where}: the menu closed on an arrow`);
    assert.deepEqual(problems, [], `${where}: ${problems.join('; ')}`);
    ok(17);
    await ctx.close();
  }
  console.log(`sidenav account menu: ${checked} checks passed in Chromium`);
} finally {
  await browser.close();
}
