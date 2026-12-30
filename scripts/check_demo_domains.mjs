#!/usr/bin/env node
/**
 * Demo content names only domains that are ours or reserved for examples.
 *
 * Meridian 2.7.1 shipped demo URLs on a domain Efolusi does not own. Anyone can
 * register such a domain and serve what they like to every page that copies the demo.
 *
 * Three rules:
 *
 *   1. Fails when any tracked file names efolusi.<tld> for a tld other than
 *      com. The reverse-DNS key `com.efolusi.meridian` is not a hostname and
 *      stays. The whole tree is scanned, generated files included.
 *   2. Fails when demo content or docs name a hostname that is not reserved
 *      (*.example, *.invalid, *.test, localhost, the IANA example domains) and
 *      not on ALLOWED_HOSTS, each entry with its reason. An allow-list entry
 *      that nothing uses any more fails, so the list stays short and true.
 *   3. Fails when demo content or docs show a mailbox on a domain that can
 *      receive mail, other than the three in ALLOWED_EMAILS: hi@ (contact),
 *      security@ (security reports), noreply@ (sender), all at efolusi.com.
 *      No alias, no other mailbox. Samples use a reserved name.
 *
 *   node scripts/check_demo_domains.mjs           run the gate
 *   node scripts/check_demo_domains.mjs --list    also print the full inventory
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isMain } from './is_main.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Real third-party hosts demo content may name, each with the reason. Exact host match only. */
export const ALLOWED_HOSTS = [
  { host: 'efolusi.com', reason: 'ours: the Efolusi site, named as a link or example source' },
  { host: 'meridian.efolusi.com', reason: 'ours: this design system, its CDN URLs and docs' },
  { host: 'my.efolusi.com', reason: 'ours: the account site, named in the agent readiness guide as the sign-in class' },
  { host: 'komando.efolusi.com', reason: 'ours: a product site, the example in the agent readiness guide' },
  { host: 'isitagentready.com', reason: 'the agent readiness scanner the guide measures against' },
  { host: 'github.com', reason: 'the project repository and the repositories of the tools the docs credit' },
  { host: 'www.npmjs.com', reason: 'the published package page' },
  { host: 'img.shields.io', reason: 'README status badges' },
  { host: 'unpkg.com', reason: 'pinned CDN URLs in install snippets, gated by check_cdn_sri.mjs' },
  { host: 'lucide.dev', reason: 'credit and licence link for the icon set' },
  { host: 'komando.efolusi.com', reason: 'ours: the Komando product site, named as a fact in the CSP guidance' },
  { host: 'modelcontextprotocol.io', reason: 'credit link for the Model Context Protocol the mcp/ server implements' },
  { host: 'npmjs.com', reason: 'the npm registry, named in the release steps' },
  { host: 'opensource.org', reason: 'licence text link (Apache-2.0)' },
  {
    host: 'schema.org',
    reason: 'JSON-LD vocabulary identifier in the site metadata, an identifier that is never fetched',
  },
  { host: 'www.w3.org', reason: 'XML namespace of an inline SVG data URI, an identifier that is never fetched' },
];

/**
 * The only mailboxes demo content and docs may show on a domain that can receive mail.
 * No alias, no other mailbox. Sample addresses stay on reserved names (ada@fernwick.example).
 */
export const ALLOWED_EMAILS = [
  { email: 'hi@efolusi.com', reason: 'contact shown to users' },
  { email: 'security@efolusi.com', reason: 'security reports, after GitHub private reporting' },
  { email: 'noreply@efolusi.com', reason: 'sender address of mail we send' },
];

const RESERVED_TLDS = new Set(['example', 'invalid', 'test', 'localhost']);
const RESERVED_APEXES = ['example.com', 'example.net', 'example.org'];

/** Demo content: what a reader copies into their own page. Generated copies (llms-full.txt, site/registry) are left to rule 1. */
const DEMO_SCOPE = [
  /^components\/.*(\.prompt\.md|\.card\.html|\.jsx)$/,
  /^site\/examples\//,
  /^(blocks|showcases|starters|guidelines)\//,
  /^[A-Za-z_-]+\.(md|html)$/,
  /^(site\/[A-Za-z]+\.dc\.html|site\/support-patches\.md|mcp\/README\.md|skills\/.*\.md|\.github\/.*\.md)$/,
  /^llms(-full)?\.txt$/,
];

/** Release history and licence texts quote hosts and names of the past; they are not demo content or live docs. */
const HISTORY = new Set(['CHANGELOG.md', 'THIRD_PARTY_NOTICES.md']);

/** This script and its test name the pattern they police. */
const SELF = new Set(['scripts/check_demo_domains.mjs', 'tests/check-demo-domains.test.mjs']);
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip)$/i;

// A subdomain chain ending in efolusi.<tld>. `com.efolusi.meridian` is the reverse-DNS extension key.
const OWNED = /(?<![a-z0-9_-])((?:[a-z0-9-]+\.)*efolusi\.([a-z]+))(?![a-z0-9_])/gi;

// Real top-level domains that demo content plausibly names. Left out on purpose: id, md, sh, py, rs, js, info,
// me, so, which are also property names, file extensions and methods (console.info).
const TLDS = 'com|org|net|io|dev|app|ai|co|tv|xyz|cloud|tech|edu|gov|example|invalid|test';
const LABEL = '[a-z0-9](?:[a-z0-9-]*[a-z0-9])?';
const HOST_IN_URL = `(?:https?:)?//(${LABEL}(?:\\.${LABEL})*\\.[a-z]{2,})(?![a-z0-9-])`;
const HOST_BARE = `(?<![a-z0-9@_/.-])(${LABEL}(?:\\.${LABEL})*\\.(?:${TLDS}))(?![a-z0-9_-]|\\.[a-z0-9])`;
const HOST_EMAIL = `@(${LABEL}(?:\\.${LABEL})*\\.[a-z]{2,})(?![a-z0-9-])`;
const HOSTS = new RegExp(`${HOST_IN_URL}|${HOST_EMAIL}|${HOST_BARE}`, 'gi');

// A mailbox: local part, @, a host whose last label is letters (so `react@18.3.1` and `@scope/pkg` are not mailboxes).
const EMAIL = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,})(?![A-Za-z0-9-])/g;

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/** Every `efolusi.<tld>` hostname with a tld other than com, with its line. */
export function ownedDomainHits(text) {
  const hits = [];
  for (const m of text.matchAll(OWNED)) {
    const host = m[1].toLowerCase();
    if (m[2].toLowerCase() === 'com') continue;
    if (host.startsWith('com.efolusi.')) continue;
    hits.push({ line: lineOf(text, m.index), host: m[1] });
  }
  return hits;
}

/** Every hostname named in the text, in order, with its line. */
export function hostnames(text) {
  const found = [];
  for (const m of text.matchAll(HOSTS)) {
    const host = (m[1] ?? m[2] ?? m[3]).toLowerCase();
    found.push({ line: lineOf(text, m.index), host });
  }
  return found;
}

/** Every mailbox named in the text that is neither on a reserved domain nor on ALLOWED_EMAILS. */
export function emailViolations(text) {
  const bad = [];
  for (const m of text.matchAll(EMAIL)) {
    const email = m[0].toLowerCase();
    if (isReserved(m[1]) || ALLOWED_EMAILS.some((a) => a.email === email)) continue;
    bad.push({ line: lineOf(text, m.index), email: m[0] });
  }
  return bad;
}

export function isReserved(host) {
  const h = host.toLowerCase();
  if (h === 'localhost') return true;
  if (RESERVED_TLDS.has(h.slice(h.lastIndexOf('.') + 1))) return true;
  return RESERVED_APEXES.some((apex) => h === apex || h.endsWith(`.${apex}`));
}

export function allowReason(host) {
  return ALLOWED_HOSTS.find((entry) => entry.host === host.toLowerCase())?.reason;
}

/** Hosts demo content names, sorted into reserved (counted), allowed (reason on file) and unreviewed. */
export function demoHostInventory(files) {
  const unreviewed = new Map();
  const allowedUsed = new Set();
  let reservedCount = 0;
  for (const { path, text } of files) {
    if (HISTORY.has(path) || !DEMO_SCOPE.some((re) => re.test(path))) continue;
    for (const { host } of hostnames(text)) {
      if (isReserved(host)) reservedCount += 1;
      else if (allowReason(host)) allowedUsed.add(host);
      else {
        const paths = unreviewed.get(host) ?? [];
        if (!paths.includes(path)) paths.push(path);
        unreviewed.set(host, paths);
      }
    }
  }
  return { unreviewed, reservedCount, allowedUsed };
}

export function scanTree(files) {
  const ownedViolations = [];
  const emailBad = [];
  for (const { path, text } of files) {
    if (SELF.has(path) || HISTORY.has(path) || !DEMO_SCOPE.some((re) => re.test(path))) continue;
    for (const { line, email } of emailViolations(text)) emailBad.push({ path, line, email });
  }
  for (const { path, text } of files) {
    if (SELF.has(path)) continue;
    for (const { line, host } of ownedDomainHits(text)) ownedViolations.push({ path, line, host });
  }
  const inventory = demoHostInventory(files.filter(({ path }) => !SELF.has(path)));
  const unusedAllowed = ALLOWED_HOSTS.map((e) => e.host).filter((h) => !inventory.allowedUsed.has(h));
  const hostViolations = [...inventory.unreviewed].map(([host, paths]) => ({ host, paths }));
  return { ownedViolations, emailViolations: emailBad, hostViolations, unusedAllowed, inventory };
}

/** Tracked text files as { path, text }. */
export function trackedFiles() {
  return execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\n')
    .filter((p) => p && !BINARY.test(p))
    .flatMap((path) => {
      try {
        return [{ path, text: readFileSync(new URL(`../${path}`, import.meta.url), 'utf8') }];
      } catch {
        return [];
      }
    });
}

function main() {
  const {
    ownedViolations,
    emailViolations: emailBad,
    hostViolations,
    unusedAllowed,
    inventory,
  } = scanTree(trackedFiles());
  const out = [];
  if (ownedViolations.length) {
    out.push(
      "A domain that is not Efolusi's own appears in the tree. Use a reserved example name " +
        '(for example demo.fernwick.example) or efolusi.com:',
      ...ownedViolations.map((v) => `  ${v.path}:${v.line}: ${v.host}`),
    );
  }
  if (hostViolations.length) {
    out.push(
      'Demo content and docs name a domain that is not reserved and not on the allow-list. Use a *.example, ' +
        '*.test or *.invalid name, or add the host to ALLOWED_HOSTS with its reason:',
      ...hostViolations.map((v) => `  ${v.host}: ${v.paths.join(', ')}`),
    );
  }
  if (emailBad.length) {
    out.push(
      'Demo content and docs show a mailbox that is not allowed. Only ' +
        `${ALLOWED_EMAILS.map((a) => a.email).join(', ')} may appear on a real domain; use a reserved name ` +
        '(ada@fernwick.example) for samples:',
      ...emailBad.map((v) => `  ${v.path}:${v.line}: ${v.email}`),
    );
  }
  if (unusedAllowed.length) {
    out.push(
      'Allow-list entries that no demo content names any more (remove them from ALLOWED_HOSTS):',
      ...unusedAllowed.map((h) => `  ${h}`),
    );
  }
  const { unreviewed, reservedCount, allowedUsed } = inventory;
  if (process.argv.includes('--list')) {
    process.stdout.write(`reserved names: ${reservedCount} mentions\nallowed (${allowedUsed.size}):\n`);
    for (const host of [...allowedUsed].sort()) process.stdout.write(`  ${host.padEnd(24)} ${allowReason(host)}\n`);
    process.stdout.write(`unreviewed (${unreviewed.size}):\n`);
    for (const [host, paths] of [...unreviewed].sort())
      process.stdout.write(`  ${host.padEnd(28)} ${paths.join(', ')}\n`);
  }
  if (out.length) {
    process.stderr.write(`${out.join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(
    `demo domains: ok (${reservedCount} reserved-name mentions, ${allowedUsed.size} allowed hosts; node scripts/check_demo_domains.mjs --list)\n`,
  );
}

if (isMain(import.meta.url)) main();
