#!/usr/bin/env node
// The phone menu check every Efolusi site runs in its own CI against its own page (header standard, line 45).
// It needs only Playwright, and works on any header: Meridian's SiteHeader, a site's own header, or plain markup.
//
//   node check_phone_menu.mjs <url> [--github required] [--widths 320,390]
//
// At each width (320 and 390 by default), light and dark, it opens the phone menu (the first visible button with
// aria-expanded="false" and aria-controls, or a button named like "menu") and reads every visible link and button in the
// panel it controls. It fails when:
//   - a link with hreflang is a row of the panel (half its width or wider): the language belongs in the row of boxed tools;
//   - a control named like a theme switch is a row: the theme is a boxed tool;
//   - the panel has no row of boxed tools at its end: two or more controls under half the panel's width, each at least 44px
//     high, all on one top within 1px, and nothing but rows above them;
//   - with --github required (a site whose repository is public): no control in that row points to github.com.
// The exit code is 0 when every width and theme passes, 1 when any fails, 2 on a usage error. A site pins the copy it runs
// to a Meridian tag (see components/marketing/SiteHeader.prompt.md, "Check a site's phone menu").
// Meridian's own CI runs checkPhoneMenu() through scripts/check_site_header_menu.mjs, on SiteHeader and on a broken page.

import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// The launch flags every Meridian browser check uses. A site copies chrome_launch.mjs beside this file; it imports nothing.
import { launchOptions } from './chrome_launch.mjs';

/** Runs in the page with the menu open. Returns what checkPhoneMenu judges. */
export const readPhoneMenu = () => {
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const button = document.querySelector('[aria-expanded="true"][aria-controls]');
  const panel = button && document.getElementById(button.getAttribute('aria-controls'));
  if (!panel) return { panel: null, controls: [] };
  const box = panel.getBoundingClientRect();
  const style = getComputedStyle(panel);
  const inner = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const controls = [...panel.querySelectorAll('a[href],button')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(),
      name: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' '),
      href: el.getAttribute('href') || '',
      hreflang: el.getAttribute('hreflang') || '',
      top: r.top,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    };
  });
  return { panel: { width: inner }, controls };
};

const THEME = /\b(theme|tema|dark|light|gelap|terang)\b/i;

/** Judges one open menu. Returns a list of failures, empty when line 45 holds. */
export function judgePhoneMenu({ panel, controls }, { github = false } = {}) {
  if (!panel) return ['no open phone menu: no element with aria-expanded="true" controls a panel'];
  const failures = [];
  const isRow = (c) => c.width >= panel.width / 2;
  for (const c of controls.filter(isRow)) {
    if (c.hreflang)
      failures.push(`"${c.name}" (hreflang ${c.hreflang}) is a full-width row; the language is a boxed tool`);
    if (THEME.test(c.name)) failures.push(`"${c.name}" is a full-width row; the theme is a boxed tool`);
  }
  // The tools: the controls after the last row, in document order.
  const lastRow = controls.findLastIndex(isRow);
  const tools = controls.slice(lastRow + 1);
  if (tools.length < 2)
    failures.push(`the panel ends with ${tools.length} boxed tools, expected language, theme and GitHub in a row`);
  else {
    if (tools.some((t) => Math.abs(t.top - tools[0].top) > 1))
      failures.push(`the boxed tools are not one row (tops ${tools.map((t) => t.top.toFixed(0)).join(', ')})`);
    for (const t of tools)
      if (t.height < 43.5) failures.push(`tool "${t.name}" is ${t.height.toFixed(0)}px high, under 44px`);
    const rowsBelow = controls.filter((c, i) => i <= lastRow && c.top >= tools[0].bottom - 1);
    if (rowsBelow.length) failures.push(`"${rowsBelow[0].name}" sits under the boxed tools; they come last`);
  }
  if (github && !tools.some((t) => /^https?:\/\/(www\.)?github\.com\//.test(t.href)))
    failures.push('no GitHub tool in the row (--github required)');
  return failures;
}

/** Opens the phone menu on a page already loaded and judges it. */
export async function checkPhoneMenu(page, options = {}) {
  const opened = await page.evaluate(() => {
    const visible = (el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== 'none';
    const buttons = [...document.querySelectorAll('button')].filter(visible);
    const menu =
      buttons.find((b) => b.getAttribute('aria-expanded') === 'false' && b.hasAttribute('aria-controls')) ||
      buttons.find((b) => /menu/i.test(b.getAttribute('aria-label') || b.textContent || ''));
    if (!menu) return false;
    menu.click();
    return true;
  });
  if (!opened) return ['no menu button at this width'];
  await page.waitForTimeout(300);
  return judgePhoneMenu(await page.evaluate(readPhoneMenu), options);
}

const main = async () => {
  const args = process.argv.slice(2);
  const url = args.find((a) => !a.startsWith('--') && !/^\d|required|optional/.test(a));
  const flag = (name) => {
    const i = args.indexOf(name);
    return i === -1 ? undefined : args[i + 1];
  };
  if (!url) {
    console.error('usage: node check_phone_menu.mjs <url> [--github required] [--widths 320,390]');
    process.exit(2);
  }
  const github = flag('--github') === 'required';
  const widths = (flag('--widths') || '320,390').split(',').map(Number);
  const { chromium } = await import('playwright');
  const browser = await chromium.launch(launchOptions());
  const failures = [];
  try {
    for (const width of widths)
      for (const scheme of ['light', 'dark']) {
        const ctx = await browser.newContext({
          viewport: { width, height: 844 },
          deviceScaleFactor: 2,
          hasTouch: true,
          isMobile: true,
          colorScheme: scheme,
        });
        const page = await ctx.newPage();
        await page.goto(url, { waitUntil: 'load' });
        for (const f of await checkPhoneMenu(page, { github })) failures.push(`${width}px ${scheme}: ${f}`);
        await ctx.close();
      }
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error(`phone menu: FAIL on ${url}`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(
    `phone menu: PASS on ${url} at ${widths.join(', ')}px, light and dark${github ? ', GitHub required' : ''}`,
  );
};

// The real paths, so the check also runs from a folder with a space or behind a symbolic link. Written out here and not taken from
// is_main.mjs, because a site copies this file.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
