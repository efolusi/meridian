// Real Chromium: the docs page of each component that has Indonesian guidance (site/guidance.id.json, MD223) shows those
// paragraphs in Indonesian mode, in the order of the file, and none of them in English mode (MD240).
// The pages come from the repo through a route handler, React and Babel from node_modules instead of unpkg: no server, no network.
// Every failed case is collected and listed; the exit code is 1 when any failed.
// Optional argv[2] is an installed playwright entrypoint; EXECUTABLE_PATH picks the browser.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const { chromium } = await import(process.argv[2] || 'playwright');
const root = new URL('../', import.meta.url).pathname;
const ORIGIN = 'http://meridian.test';
const VENDOR = {
  'https://unpkg.com/react@18.3.1/umd/react.production.min.js': 'node_modules/react/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js':
    'node_modules/react-dom/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone@7.29.0/babel.min.js': 'node_modules/@babel/standalone/babel.min.js',
};
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.jsx': 'text/javascript',
};

const guidance = JSON.parse(await readFile(path.join(root, 'site/guidance.id.json'), 'utf8'));
const registrySource = await readFile(path.join(root, 'site/registry.js'), 'utf8');
const registry = JSON.parse(registrySource.slice(registrySource.indexOf('['), registrySource.lastIndexOf(';')));
const groupOf = (name) => registry.find((g) => g.items.some((i) => i.name === name))?.id;

const failed = [];
const check = (ok, message) => {
  if (!ok) failed.push(message);
};
check(Object.keys(guidance).length > 0, 'site/guidance.id.json is empty');

const browser = await chromium.launch(
  process.env.EXECUTABLE_PATH ? { executablePath: process.env.EXECUTABLE_PATH } : {},
);
let cases = 0;
try {
  for (const lang of ['id', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    await ctx.addInitScript((l) => {
      try {
        localStorage.setItem('efolusi-site-lang', l);
      } catch {}
    }, lang);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => failed.push(`${lang}: page error: ${e.message}`));
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (VENDOR[url])
        return route.fulfill({
          status: 200,
          contentType: 'text/javascript',
          body: await readFile(path.join(root, VENDOR[url])),
        });
      if (!url.startsWith(`${ORIGIN}/`)) return route.abort();
      const file = path.join(root, decodeURIComponent(new URL(url).pathname));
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
    await page.goto(`${ORIGIN}/site/Components.dc.html`, { waitUntil: 'load' });
    await page.waitForSelector('main h1', { timeout: 30000 });
    for (const [name, paragraphs] of Object.entries(guidance)) {
      const group = groupOf(name);
      check(Boolean(group), `${name}: not in the registry`);
      if (!group) continue;
      await page.evaluate((hash) => (location.hash = hash), `${group}/${name}`);
      await page.waitForFunction((n) => document.querySelector('main h1')?.textContent === n, name, { timeout: 30000 });
      await page.waitForTimeout(400);
      const shown = await page.evaluate(() =>
        [...document.querySelectorAll('[data-guidance-id] p')].map((p) => p.textContent.trim()),
      );
      cases += 1;
      if (lang === 'id') {
        check(
          JSON.stringify(shown) === JSON.stringify(paragraphs),
          `${name} (id): shows ${shown.length} guidance paragraph(s), the file holds ${paragraphs.length}`,
        );
      } else {
        check(
          shown.length === 0,
          `${name} (en): shows ${shown.length} Indonesian guidance paragraph(s), none expected`,
        );
      }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (failed.length) {
  console.error(`check_site_guidance_id: ${failed.length} failed of ${cases}\n  ${failed.join('\n  ')}`);
  process.exit(1);
}
console.log(
  `check_site_guidance_id: ${cases} component pages checked (Indonesian shows the guidance, English does not)`,
);
