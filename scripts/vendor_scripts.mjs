// The React, ReactDOM and Babel builds the docs site, the showcases and the smoke page load, copied into site/vendor/
// (licences beside them, THIRD_PARTY_NOTICES.md). Pages in the repo load the copies by path; the page runtime
// (site/support.js) and the copyable blocks and starters still name the public CDN URL, so a browser check serves each
// CDN URL from its copy and never reaches the network. A CDN URL with no copy is refused, so a new one cannot slip in.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const CDN_HOSTS = ['unpkg.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'esm.sh', 'cdn.skypack.dev'];

/** Public CDN URL -> its copy, relative to the repo root. */
export const VENDORED = new Map([
  ['https://unpkg.com/react@18.3.1/umd/react.production.min.js', 'site/vendor/react-18.3.1/react.production.min.js'],
  ['https://unpkg.com/react@18.3.1/umd/react.development.js', 'site/vendor/react-18.3.1/react.development.js'],
  [
    'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js',
    'site/vendor/react-dom-18.3.1/react-dom.production.min.js',
  ],
  [
    'https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js',
    'site/vendor/react-dom-18.3.1/react-dom.development.js',
  ],
  ['https://unpkg.com/@babel/standalone@7.29.0/babel.min.js', 'site/vendor/babel-standalone-7.29.0/babel.min.js'],
]);

/** The copies that are not on disk, as repo-relative paths. */
export function missingVendored(root) {
  return [...VENDORED.values()].filter((file) => !existsSync(join(root, file)));
}

/** Stops a browser check before it starts when a copy is missing, with the file named. */
export function requireVendored(root, tool) {
  const missing = missingVendored(root);
  if (missing.length === 0) return;
  console.error(`${tool}: vendored script missing: ${missing.join(', ')}`);
  console.error(
    `${tool}: restore it from its npm package at the pinned version (THIRD_PARTY_NOTICES.md, "Scripts for the docs site").`,
  );
  process.exit(1);
}

export function isCdnUrl(url) {
  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  return CDN_HOSTS.includes(host);
}

/**
 * Serves every CDN request of a Playwright page from its copy. A CDN URL without a copy is aborted and pushed to
 * `refused`, which the caller reports as a failure.
 */
export async function serveVendored(page, root, refused) {
  await page.route(isCdnUrl, (route) => {
    const url = route.request().url();
    const file = VENDORED.get(url);
    if (!file) {
      refused.push(url);
      return route.abort();
    }
    return route.fulfill({
      status: 200,
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync(join(root, file)),
    });
  });
}
