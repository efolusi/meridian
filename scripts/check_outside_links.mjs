#!/usr/bin/env node
// The link check every Efolusi site runs in its own CI against its own pages: a link that leaves the site opens a new tab and says so,
// a link inside the site stays in the tab. Meridian's parts decide it from the address (renderLink in components/runtime/runtime.jsx);
// this finds the links a page writes by itself. It needs only Playwright.
//
//   node check_outside_links.mjs <url>... [--site host,host] [--same-tab host,host] [--max 200]
//
// It opens each address, reads every <a href>, and follows the links inside the site until every page was read or --max pages were. It
// fails when:
//   - an outside link (http or https, another host) has no target="_blank", no rel="noopener" (or "noreferrer", which includes it), or
//     no words for the new tab in its accessible name, in the language of the link ("new tab", or "tab baru" inside lang="id");
//   - an inside link (the same host, mailto:, tel:, another scheme) opens a new tab;
//   - a page does not load, a start address shows no link, or there are more pages than --max: a check that saw less than the site is
//     no pass. An address that ends like a file is not opened; the result names it, because /docs/node.js can be a page.
// A link with `download` may do either. --site names the hosts that are the site itself, when it runs on a local or a preview address.
// --same-tab names other hosts that stay in the tab, next to my.efolusi.com, whose sign-in returns.
// The exit code is 0 when every link is right, 1 when one is wrong, 2 on a usage error. A site pins the copy it runs to a Meridian tag
// (see components/display/Link.prompt.md, "Check a site's links").

import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
// The launch flags every Meridian browser check uses. A site copies chrome_launch.mjs beside this file; it imports nothing.
import { launchOptions } from './chrome_launch.mjs';

const SAME_TAB = ['my.efolusi.com'];

/** Runs in the page: every link with an address, as judgeLinks reads it. */
export const readLinks = () =>
  [...document.querySelectorAll('a[href]')].map((a) => {
    const labelled = (a.getAttribute('aria-labelledby') || '')
      .split(/\s+/)
      .map((id) => (id && document.getElementById(id)?.textContent) || '')
      .join(' ')
      .trim();
    const pictures = [...a.querySelectorAll('img[alt],[aria-label]')].map(
      (el) => el.getAttribute('aria-label') || el.getAttribute('alt') || '',
    );
    const name = labelled || a.getAttribute('aria-label') || [a.textContent, ...pictures].join(' ');
    return {
      href: a.href,
      name: name.trim().replace(/\s+/g, ' '),
      target: a.getAttribute('target') || '',
      rel: a.getAttribute('rel') || '',
      download: a.hasAttribute('download'),
      lang: a.closest('[lang]')?.getAttribute('lang') || '',
    };
  });

const parse = (href) => {
  try {
    return new URL(href);
  } catch {
    return null;
  }
};
const isWeb = (url) => /^https?:$/.test(url?.protocol ?? '');

/** Judges the links of one page. `hosts` are the site's own. Returns a list of failures, empty when every link is right. */
export function judgeLinks(links, { hosts, sameTab = [] }) {
  const failures = [];
  for (const link of links) {
    if (link.download) continue;
    const url = parse(link.href);
    const outside = isWeb(url) && ![...hosts, ...SAME_TAB, ...sameTab].includes(url.host);
    const opens = link.target === '_blank';
    const what = `"${link.name || '(no name)'}" (${link.href})`;
    if (!outside) {
      if (opens) failures.push(`${what} stays on the site and opens a new tab`);
      continue;
    }
    if (!opens) {
      failures.push(`${what} leaves the site and has no target="_blank"`);
      continue;
    }
    if (!/\bno(?:opener|referrer)\b/i.test(link.rel)) failures.push(`${what} opens a new tab without rel="noopener"`);
    const words = /^id\b/i.test(link.lang) ? 'tab baru' : 'new tab';
    if (!link.name.toLowerCase().includes(words))
      failures.push(`${what} opens a new tab and its name does not say "${words}"`);
  }
  return failures;
}

const likeFile = (address) => /\.(?!html?$)[a-z][a-z0-9]{1,8}$/i.test(new URL(address).pathname);

/** The addresses inside the site a page links to, without their anchors: its pages, and those that end like a file. */
function insideOf(links, hosts) {
  const found = new Set();
  for (const link of links) {
    const url = parse(link.href);
    if (link.download || !isWeb(url) || !hosts.includes(url.host)) continue;
    url.hash = '';
    found.add(url.href);
  }
  return [...found];
}

/** The pages of the site a page links to, without their anchors. Files (a picture, an archive, a feed) are not pages. */
export const pagesOf = (links, hosts) => insideOf(links, hosts).filter((address) => !likeFile(address));

/** Reads every page from `starts` on, with a Playwright page. Returns { pages, links, files, failures }. */
export async function checkOutsideLinks(page, starts, { site = [], sameTab = [], max = 200 } = {}) {
  const hosts = [...new Set([...starts.map((s) => new URL(s).host), ...site])];
  const served = new Set(starts.map((s) => new URL(s).host));
  const queue = starts.map((s) => new URL(s).href);
  const first = new Set(queue);
  const seen = new Set(queue);
  const files = new Set();
  const failures = [];
  let pages = 0;
  let count = 0;
  for (const address of queue) {
    if (pages === max) {
      failures.push(`more than ${max} pages: ${queue.length - max} were found and not read (--max)`);
      break;
    }
    pages += 1;
    const response = await page.goto(address, { waitUntil: 'load' }).catch((error) => error);
    if (response instanceof Error || (response && !response.ok())) {
      failures.push(`${address}: did not load (${response instanceof Error ? response.message : response.status()})`);
      continue;
    }
    // A page drawn in the browser has its links after the load event, and Meridian's parts settle the site's host once they hydrate.
    await page.waitForSelector('a[href]', { state: 'attached', timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    const links = await page.evaluate(readLinks);
    count += links.length;
    if (!links.length && first.has(address)) failures.push(`${address}: no link was found`);
    for (const failure of judgeLinks(links, { hosts, sameTab })) failures.push(`${address}: ${failure}`);
    for (const next of insideOf(links, [...served])) {
      if (seen.has(next)) continue;
      if (likeFile(next)) {
        files.add(next);
        continue;
      }
      seen.add(next);
      queue.push(next);
    }
  }
  return { pages, links: count, files: [...files], failures };
}

const main = async () => {
  const usage = () => {
    console.error(
      'usage: node check_outside_links.mjs <url>... [--site host,host] [--same-tab host,host] [--max 200] (a url starts with http)',
    );
    process.exit(2);
  };
  const starts = [];
  const flags = {};
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    if (['--site', '--same-tab', '--max'].includes(args[i]) && args[i + 1]) flags[args[i]] = args[(i += 1)];
    else if (isWeb(parse(args[i]))) starts.push(args[i]);
    else usage();
  }
  const max = Number(flags['--max'] ?? 200);
  if (!starts.length || !Number.isInteger(max) || max < 1) usage();
  const list = (name) => (flags[name] || '').split(',').filter(Boolean);
  // Loaded only when the script runs, and by require: the unit tests import this file where Playwright is not installed, and their
  // bundler would look for it.
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch(launchOptions());
  let result;
  try {
    const page = await browser.newPage();
    result = await checkOutsideLinks(page, starts, { site: list('--site'), sameTab: list('--same-tab'), max });
  } finally {
    await browser.close();
  }
  const { pages, links, files, failures } = result;
  if (files.length) console.log(`outside links: not opened, they end like a file: ${files.join(', ')}`);
  if (failures.length) {
    console.error(`outside links: FAIL, ${failures.length} on ${pages} page(s)`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }
  console.log(`outside links: PASS, ${links} links on ${pages} page(s)`);
};

// The real paths, so the check also runs from a folder with a space or behind a symbolic link. Written out here and not taken from
// is_main.mjs, because a site copies this file.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
