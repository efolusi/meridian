// MD194 (draft): the gate every email sample must pass. Pure checks (exported, tested without a browser) and a browser run that feeds them.
//   node scripts/check_email_samples.mjs <dir> [--skip prefix,prefix] [--playwright <entry>]
// For each <name>.html in <dir> that has a <name>.txt twin: the HTML rules, the text twin rules, then a render at 375 and 600 px,
// light and dark, in Chromium: sideways scroll, card width, button height, smallest text, and the contrast of every text node
// against the background it is drawn on. Exit 1 on any problem. This is Chromium only: it says nothing about Gmail, Apple Mail or Outlook.
// The browser run is a heavy run on the shared Mac: start it through ~/.claude/bin/one-heavy-run with nice -n 10.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export const LIMITS = { htmlBytes: 100 * 1024, textColumns: 72, tap: 44, card: 600, minFont: 12, text: 4.5, large: 3 }

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const rgb = (s) => {
  const hex = String(s).match(/^#([0-9a-f]{6})$/i)
  if (hex) { const n = parseInt(hex[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
  return (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number)
}
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
export const contrastRatio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

// rows: { color, bg, size, weight, text }. 4.5:1, or 3:1 for text of 24 px or more, or 18.66 px and bold.
export function checkContrast(rows) {
  const out = []
  const seen = new Set()
  for (const r of rows) {
    const large = r.size >= 24 || (r.size >= 18.66 && r.weight >= 700)
    const need = large ? LIMITS.large : LIMITS.text
    const ratio = contrastRatio(r.color, r.bg)
    const key = `${r.color}|${r.bg}|${large}`
    if (ratio < need && !seen.has(key)) { seen.add(key); out.push(`contrast ${ratio.toFixed(2)} is under ${need}: "${String(r.text).slice(0, 40)}" ${r.color} on ${r.bg}`) }
  }
  return out
}

// One message per problem in the HTML source; an empty list means it is sound.
export function checkHtml(html) {
  const out = []
  const has = (re) => re.test(html)
  if (Buffer.byteLength(html) > LIMITS.htmlBytes) out.push(`${Buffer.byteLength(html)} bytes: Gmail clips over about 102 KB, the limit here is ${LIMITS.htmlBytes} bytes`)
  if (!has(/<html[^>]*\blang="[a-z-]+"/i)) out.push('<html> has no lang')
  if (!has(/<title>[^<]+<\/title>/i)) out.push('no <title>')
  for (const [needle, re] of [['var(', /var\(/], ['<link', /<link\b/i], ['@font-face', /@font-face/], ['@import', /@import/], ['<script', /<script\b/i], ['display:flex', /display:\s*(inline-)?flex/], ['display:grid', /display:\s*grid/], ['position:', /position:\s*(absolute|fixed|sticky)/]]) {
    if (has(re)) out.push(`uses ${needle}, which mail clients drop`)
  }
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    if (!/\bwidth="\d+"/.test(tag) || !/\bheight="\d+"/.test(tag)) out.push(`image without width and height: ${tag.slice(0, 60)}`)
    if (!/\balt="/.test(tag)) out.push(`image without alt: ${tag.slice(0, 60)}`)
    if (/\bwidth="1"/.test(tag) && /\bheight="1"/.test(tag)) out.push(`tracking pixel: ${tag.slice(0, 60)}`)
  }
  return out
}

// The plain-text twin: lines up to 72 characters (a bare URL may be longer), no no-break space, every https link of the HTML present.
export function checkText(text, html) {
  const out = []
  text.split('\n').forEach((line, i) => {
    if (line.length > LIMITS.textColumns && !/^https?:\/\/\S+$/.test(line)) out.push(`line ${i + 1} is ${line.length} characters (limit ${LIMITS.textColumns})`)
  })
  if (text.includes(' ')) out.push('text twin contains a no-break space')
  const links = new Set([...html.matchAll(/href="(https:\/\/[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))
  for (const l of links) if (!text.includes(l)) out.push(`link ${l} is not in the text twin`)
  return out
}

// m: one render { viewport, scrollWidth, card: { w }, button: { h } | null, minFont }.
export function checkLayout(m) {
  const out = []
  if (m.scrollWidth > m.viewport) out.push(`sideways scroll at ${m.viewport} px (page ${m.scrollWidth} px)`)
  if (m.card && m.card.w > LIMITS.card) out.push(`card is ${m.card.w} px wide, the limit is ${LIMITS.card}`)
  if (m.button && m.button.h < LIMITS.tap) out.push(`button is ${m.button.h} px tall, the minimum is ${LIMITS.tap}`)
  if (m.minFont < LIMITS.minFont) out.push(`smallest text is ${m.minFont} px, the minimum is ${LIMITS.minFont}`)
  return out
}

// ---- the browser run ----
// Runs in the page: every visible text node with its colour and the first opaque background above it, plus the boxes.
function measure() {
  const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' }
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; const m = c.match(/[\d.]+/g); if (m && (m.length === 3 || +m[3] === 1)) return c } return 'rgb(255, 255, 255)' }
  const texts = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.trim(); if (!t) continue
    const el = n.parentElement; if (!visible(el)) continue
    const cs = getComputedStyle(el)
    texts.push({ text: t.slice(0, 40), color: cs.color, bg: bgOf(el), size: parseFloat(cs.fontSize), weight: +cs.fontWeight })
  }
  const card = document.querySelector('td.bg-card'); const cr = card ? card.getBoundingClientRect() : null
  const btn = document.querySelector('a.t-btn'); const td = btn ? btn.closest('td') : null; const br = td ? td.getBoundingClientRect() : null
  return { viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth, card: cr ? { w: Math.round(cr.width) } : null, button: br ? { h: Math.round(br.height) } : null, minFont: Math.min(...texts.map((t) => t.size)), texts }
}

export async function run(dir, { skip = [], playwright = 'playwright' } = {}) {
  const names = fs.readdirSync(dir).filter((f) => f.endsWith('.html') && !skip.some((p) => f.startsWith(p))).map((f) => f.slice(0, -5)).sort()
  const problems = []
  const note = (name, where, list) => list.forEach((p) => problems.push(`${name} ${where}: ${p}`))
  for (const name of names) {
    const html = fs.readFileSync(path.join(dir, `${name}.html`), 'utf8')
    note(name, 'html', checkHtml(html))
    const twin = path.join(dir, `${name}.txt`)
    if (!fs.existsSync(twin)) problems.push(`${name}: no text twin ${name}.txt`)
    else note(name, 'text', checkText(fs.readFileSync(twin, 'utf8'), html))
  }
  const { chromium } = await import(playwright)
  const browser = await chromium.launch(process.env.EXECUTABLE_PATH ? { executablePath: process.env.EXECUTABLE_PATH } : {})
  let renders = 0
  try {
    for (const name of names) for (const width of [375, 600]) for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme })
      const page = await ctx.newPage()
      await page.goto(pathToFileURL(path.join(dir, `${name}.html`)).href, { waitUntil: 'load' })
      const m = await page.evaluate(measure)
      renders += 1
      note(name, `${width} ${scheme}`, [...checkLayout(m), ...checkContrast(m.texts)])
      await ctx.close()
    }
  } finally { await browser.close() }
  return { names, renders, problems }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const opt = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args.splice(i, 2)[1] : undefined }
  const skip = (opt('--skip') || '').split(',').filter(Boolean)
  const playwright = opt('--playwright') || 'playwright'
  const dir = args[0]
  if (!dir) { console.error('usage: node scripts/check_email_samples.mjs <dir> [--skip prefix,prefix] [--playwright <entry>]'); process.exit(2) }
  const { names, renders, problems } = await run(path.resolve(dir), { skip, playwright })
  console.log(`${names.length} samples (${names.join(', ')}), ${renders} renders, ${problems.length} problems`)
  for (const p of problems) console.log(`FAIL ${p}`)
  process.exit(problems.length ? 1 : 0)
}
