#!/usr/bin/env node
/**
 * Every third-party CDN tag shown to users carries the right SRI hash.
 *
 * Pages in the repo load the copies in site/vendor/ by path instead
 * (scripts/vendor_scripts.mjs). Each such tag must carry the sha384 of the
 * file it names, and each copy must hash to the pin of its CDN URL, so the
 * copy and the CDN tags shown to users stay the same bytes. A missing copy
 * fails the gate.
 *
 * The pinned React, ReactDOM and Babel URLs and their sha384 hashes live once,
 * in the page runtime (site/support.js, the `*_URL` / `*_SRI` pairs). This gate
 * scans every tracked text file for a <script src> or <link href> pointing at a
 * public CDN and fails when the tag has no integrity, no crossorigin="anonymous",
 * a hash that differs from the runtime's, or a URL nothing pins. The two
 * development React builds the smoke page loads are pinned in EXTRA_PINS here.
 * That covers the README, guidelines, hello.html, blocks, showcases, cards and
 * the snippet strings the docs pages build ('<' + SC + ' src="...">').
 *
 * Meridian's own files (https://meridian.efolusi.com/styles.css and
 * /_ds_bundle.js) are not on a public CDN and are left alone: the URLs always
 * serve the newest release, so a fixed hash would break every page on the next
 * deploy, and the npm tarball does not ship the UMD bundle, so there is no
 * versioned CDN copy to pin instead.
 *
 *   node scripts/check_cdn_sri.mjs           check the tracked files
 *   node scripts/check_cdn_sri.mjs --remote  also download each pinned URL and
 *                                            compare its hash (needs network)
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CDN_HOSTS, VENDORED } from './vendor_scripts.mjs'
import { isMain } from './is_main.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const TEXT_EXT = /\.(html|md|txt|js|mjs|cjs|jsx|ts|tsx|json|py)$/
/** Pinned files the runtime does not load itself: the development React builds site/_smoke.html uses. */
const EXTRA_PINS = new Map([
  ['https://unpkg.com/react@18.3.1/umd/react.development.js', 'sha384-hD6/rw4ppMLGNu3tX5cjIb+uRZ7UkRJ6BPkLpg4hAu/6onKUg4lLsHAs9EBPT82L'],
  ['https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js', 'sha384-u6aeetuaXnQ38mYT8rp6sbXaQe3NL9t+IBXmnYxwkUI2Hw4bsp2Wvmx4yRQF1uAm'],
])
const SKIP = [/^node_modules\//, /^site\/vendor\//, /^dist\//, /^package-lock\.json$/, /^scripts\/check_cdn_sri(\.test)?\.mjs$/]

/** URL -> "sha384-..." from the `var X_URL = "..."; var X_SRI = "...";` pairs in the runtime. */
export function readPins(runtimeSource) {
  const pins = new Map()
  const re = /var (\w+)_URL = "([^"]+)";\s*var \1_SRI = "([^"]+)";/g
  for (const m of runtimeSource.matchAll(re)) pins.set(m[2], m[3])
  return pins
}

/** Problems in one file's text, each { line, url, problem }. */
function cdnTagRe() {
  const hosts = CDN_HOSTS.map((h) => h.replace(/\./g, '\\.')).join('|')
  return new RegExp(`\\b(?:src|href)="(https://(?:${hosts})/[^"]+)"`, 'g')
}

export function scan(text, pins) {
  const problems = []
  for (const m of text.matchAll(cdnTagRe())) {
    const url = m[1]
    const start = text.lastIndexOf('<', m.index)
    const end = text.indexOf('>', m.index)
    const tag = text.slice(start, end === -1 ? undefined : end)
    const line = text.slice(0, m.index).split('\n').length
    const integrity = tag.match(/\bintegrity="([^"]*)"/)?.[1]
    const expected = pins.get(url)
    if (!expected) problems.push({ line, url, problem: 'URL is not pinned in site/support.js or EXTRA_PINS' })
    else if (!integrity) problems.push({ line, url, problem: 'missing integrity=' })
    else if (integrity !== expected) problems.push({ line, url, problem: `integrity ${integrity} does not match the pinned ${expected}` })
    if (!/\bcrossorigin="anonymous"/.test(tag)) problems.push({ line, url, problem: 'missing crossorigin="anonymous"' })
  }
  return problems
}

/**
 * Problems with tags that load a copy from site/vendor/ by a relative path, each { line, url, problem }.
 * `file` is the repo-relative path of the page; `read(repoPath)` returns the bytes or undefined when absent.
 */
export function scanVendored(text, file, read) {
  const problems = []
  for (const m of text.matchAll(/\bsrc="((?:\.{1,2}\/)+(?:site\/)?vendor\/[^"]+)"/g)) {
    const url = m[1]
    const start = text.lastIndexOf('<', m.index)
    const end = text.indexOf('>', m.index)
    const tag = text.slice(start, end === -1 ? undefined : end)
    const line = text.slice(0, m.index).split('\n').length
    const target = normalize(join(dirname(file), url))
    if (!target.startsWith('site/vendor/')) {
      problems.push({ line, url, problem: 'path does not resolve into site/vendor/' })
      continue
    }
    const bytes = read(target)
    if (!bytes) {
      problems.push({ line, url, problem: `vendored file ${target} is missing` })
      continue
    }
    const integrity = tag.match(/\bintegrity="([^"]*)"/)?.[1]
    const actual = sri(bytes)
    if (!integrity) problems.push({ line, url, problem: 'missing integrity=' })
    else if (integrity !== actual) problems.push({ line, url, problem: `integrity ${integrity} does not match the file's ${actual}` })
  }
  return problems
}

/** Problems with the copies themselves: each must exist, be pinned, and hash to its pin. */
export function checkCopies(pins, read) {
  const problems = []
  for (const [url, file] of VENDORED) {
    const expected = pins.get(url)
    const bytes = read(file)
    if (!expected) problems.push(`${file}: its URL ${url} is not pinned`)
    else if (!bytes) problems.push(`${file}: vendored copy is missing`)
    else if (sri(bytes) !== expected) problems.push(`${file}: hashes to ${sri(bytes)}, pinned ${expected}`)
  }
  return problems
}

export function sri(bytes) {
  return 'sha384-' + createHash('sha384').update(bytes).digest('base64')
}

async function main() {
  const runtimePins = readPins(readFileSync(join(ROOT, 'site/support.js'), 'utf8'))
  if (runtimePins.size === 0) {
    console.error('no *_URL / *_SRI pins found in site/support.js')
    return 1
  }
  const pins = new Map([...runtimePins, ...EXTRA_PINS])

  const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter((f) => TEXT_EXT.test(f) && !SKIP.some((re) => re.test(f)))

  const read = (repoPath) => {
    try { return readFileSync(join(ROOT, repoPath)) } catch { return undefined }
  }
  let tags = 0
  const failures = checkCopies(pins, read).map((p) => `  ${p}`)
  for (const file of files) {
    let text
    try { text = readFileSync(join(ROOT, file), 'utf8') } catch { continue }
    if (text.includes('vendor/')) {
      const local = scanVendored(text, file, read)
      for (const p of local) failures.push(`  ${file}:${p.line}  ${p.url}\n    ${p.problem}`)
    }
    if (!CDN_HOSTS.some((h) => text.includes(h))) continue
    for (const p of scan(text, pins)) failures.push(`  ${file}:${p.line}  ${p.url}\n    ${p.problem}`)
    tags += [...text.matchAll(cdnTagRe())].length
  }

  if (process.argv.includes('--remote')) {
    for (const [url, expected] of pins) {
      const res = await fetch(url)
      if (!res.ok) { failures.push(`  ${url}\n    download failed: HTTP ${res.status}`); continue }
      const actual = sri(Buffer.from(await res.arrayBuffer()))
      if (actual !== expected) failures.push(`  ${url}\n    published file hashes to ${actual}, pinned ${expected}`)
    }
  }

  if (failures.length > 0) {
    console.error(failures.join('\n'))
    console.error(`\n${failures.length} CDN or vendored script problem(s). Copy the integrity from site/support.js and add crossorigin="anonymous".`)
    return 1
  }
  console.log(`${tags} CDN tags carry the pinned SRI hashes (${pins.size} pinned URLs); ${VENDORED.size} vendored copies match their pins`)
  return 0
}

if (isMain(import.meta.url)) process.exit(await main())
