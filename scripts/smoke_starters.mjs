#!/usr/bin/env node
// Browser-contract smoke for every copyable starter page plus the Tools wizard.
// Unlike the component-demo smoke, this catches DC prop coercion, hover-style
// collisions, responsive overflow and composed-layout regressions.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { overflowCulprits } from './overflow_culprits.mjs';
import { launchOptions } from './chrome_launch.mjs';
import { requireVendored, serveVendored } from './vendor_scripts.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:8000';
const ROOT = new URL('..', import.meta.url).pathname;
const widths = [320, 375, 414, 768, 1280];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const starterPages = walk(path.join(ROOT, 'starters'))
  .filter(file => file.endsWith('.dc.html'))
  .map(file => path.relative(ROOT, file).split(path.sep).join('/'))
  .sort();

requireVendored(ROOT, 'starter smoke');
const cdnRefused = [];
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await serveVendored(page, ROOT, cdnRefused);
let pageErrors = [];
page.on('console', message => {
  const text = message.text();
  // HTTP failures are recorded by the response handler below with their URL;
  // Chromium's duplicate console line omits it and cannot distinguish favicon.
  if (message.type() === 'error' && !text.startsWith('Failed to load resource:')) pageErrors.push(text);
});
page.on('pageerror', error => pageErrors.push(error.message));
page.on('response', response => {
  if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) {
    pageErrors.push(`HTTP ${response.status()} ${response.url()}`);
  }
});


// Headless Chromium on the self-hosted runner sometimes stalls a request and
// never finishes it (seen on plain dev for icons, fonts and page sources), so
// a page can sit half-loaded. Load once more before calling it a failure: a
// real regression fails twice, a stalled request almost never does.
async function openAndWait(url, selector) {
  for (let attempt = 0; ; attempt++) {
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    try {
      await page.waitForSelector(selector, { timeout: 30000 });
      return;
    } catch (error) {
      if (attempt > 0) throw error;
      console.warn(`starter smoke: ${selector} did not appear on ${url}; reloading once`);
    }
  }
}

const failures = [];
for (const width of widths) {
  await page.setViewportSize({ width, height: width < 768 ? 900 : 800 });
  for (const rel of starterPages) {
    pageErrors = [];
    try {
      await openAndWait(`${BASE}/${rel}`, '.sc-host');
      await page.waitForTimeout(120);
    } catch (error) {
      failures.push(`${rel} @ ${width}px: DC host did not mount`);
      continue;
    }
    const state = await page.evaluate(() => ({
      errors: [...document.querySelectorAll('.sc-has-error,.sc-logic-error')]
        .map(node => node.textContent.trim()).filter(Boolean),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    // The elements to blame for an overflow: past the viewport edge, or text wider than its box.
    state.culprits = state.overflow > 1 ? await page.evaluate(overflowCulprits) : [];
    for (const error of [...new Set([...state.errors, ...pageErrors])]) {
      failures.push(`${rel} @ ${width}px: ${error}`);
    }
    if (state.overflow > 1) failures.push(`${rel} @ ${width}px: horizontal overflow +${state.overflow}px (${state.culprits.join('; ') || 'no element reaches past the viewport and no text is wider than its box'})`);

    if (width === 1280) {
      for (const anchor of await page.locator('nav a').all()) {
        await anchor.hover();
        const decoration = await anchor.evaluate(node => getComputedStyle(node).textDecorationLine);
        if (decoration.includes('underline')) {
          const label = (await anchor.textContent() || '').trim();
          failures.push(`${rel}: nav link "${label}" underlines on hover`);
        }
      }
    }
  }
}

// MD211: a long unbreakable member address must not push the ConsoleSettings page past a 320px viewport. The page's own
// text is reused (the third member's address is swapped for a 55-character host name, no hyphen, nothing to break at), so
// the check follows the markup, not a class name. Light and dark share the layout, so one theme is enough.
pageErrors = [];
await page.setViewportSize({ width: 320, height: 900 });
await openAndWait(`${BASE}/starters/dashboard/ConsoleSettings.dc.html`, '.sc-host');
await page.waitForTimeout(120);
const longMember = await page.evaluate(() => {
  const long = 'ProductionEuWestFernwickInternalHostname.fernwick.example';
  const leaf = [...document.querySelectorAll('span')].find(node => node.children.length === 0 && node.textContent.trim() === 'june@fernwick.example');
  if (!leaf) return { found: false };
  leaf.textContent = long;
  const row = leaf.closest('div');
  return {
    found: true,
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    row: row.scrollWidth - row.clientWidth,
    tail: row.lastElementChild.getBoundingClientRect().right - document.documentElement.clientWidth,
  };
});
if (!longMember.found) failures.push('ConsoleSettings @ 320px: the member address "june@fernwick.example" is not in the page, so the long-value check could not run');
else if (longMember.page > 1 || longMember.row > 1 || longMember.tail > 0.5) {
  failures.push(`ConsoleSettings @ 320px: a long member address overflows (page +${longMember.page}px, row +${longMember.row}px, role label ${longMember.tail.toFixed(1)}px past the viewport)`);
}

// The composed Tools screen exposed two visual regressions that a render-only
// smoke could not see: an always-underlined pseudo-link and a 3-step rail that
// ended at two-thirds width.
pageErrors = [];
await page.setViewportSize({ width: 1280, height: 900 });
await openAndWait(`${BASE}/showcases/tools/index.html`, '.ef-steps--h .ef-steps__marker');
await page.waitForTimeout(120);
const tools = await page.evaluate(() => {
  const steps = document.querySelector('.ef-steps--h').getBoundingClientRect();
  const markers = [...document.querySelectorAll('.ef-steps--h .ef-steps__marker')].map(node => node.getBoundingClientRect());
  const action = document.querySelector('.ef-filedrop__action');
  return {
    firstGap: markers[0].left - steps.left,
    lastGap: steps.right - markers.at(-1).right,
    actionDecoration: getComputedStyle(action).textDecorationLine,
  };
});
await page.locator('.ef-filedrop').hover();
const hoveredDecoration = await page.locator('.ef-filedrop__action').evaluate(node => getComputedStyle(node).textDecorationLine);
if (Math.abs(tools.firstGap) > 2 || Math.abs(tools.lastGap) > 2) {
  failures.push(`Tools Steps does not span edge-to-edge (start ${tools.firstGap.toFixed(1)}px, end ${tools.lastGap.toFixed(1)}px)`);
}
if (tools.actionDecoration.includes('underline') || hoveredDecoration.includes('underline')) {
  failures.push('Tools FileDrop action is underlined in default or hover state');
}
for (const error of pageErrors) failures.push(`showcases/tools: ${error}`);
for (const url of cdnRefused) failures.push(`a page asked a public CDN for a script with no copy in site/vendor/: ${url}`);

await browser.close();
if (failures.length) {
  console.error(`starter smoke: ${failures.length} failure(s):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`starter smoke: ${starterPages.length} pages × ${widths.length} widths, nav hover, a long member address, and Tools layout passed`);
