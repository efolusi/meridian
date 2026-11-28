import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio, checkContrast, checkHtml, checkText, checkLayout, LIMITS } from './check_email_samples.mjs'

// MD194 (draft): the checks that every email sample must pass, as pure functions. The browser run (render at 375 and 600 px,
// light and dark, measure) feeds them; these tests need no browser.
const GOOD = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Verify</title><style>@media (prefers-color-scheme:dark){.a{color:#fff!important}}</style></head>
<body><table role="presentation" width="100%"><tr><td><img src="logo.png" width="30" height="30" alt=""><a href="https://my.efolusi.com/verify?token=abc">Verify email address</a></td></tr></table></body></html>`

test('the contrast ratio is the WCAG ratio', () => {
  assert.equal(contrastRatio('#000000', '#FFFFFF').toFixed(2), '21.00')
  assert.equal(contrastRatio('rgb(30, 26, 20)', 'rgb(205, 143, 105)').toFixed(2), '6.37')
})

test('a text pair under 4.5:1 fails, and under 3:1 when the text is large', () => {
  const rows = [
    { color: '#777777', bg: '#FFFFFF', size: 16, weight: 400, text: 'small grey' },
    { color: '#777777', bg: '#FFFFFF', size: 26, weight: 700, text: 'Big grey' },
    { color: '#1E1A14', bg: '#FFFFFF', size: 16, weight: 400, text: 'ink' },
  ]
  const problems = checkContrast(rows)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /small grey.*4\.48.*4\.5/)
})

test('a clean sample has no HTML problems', () => {
  assert.deepEqual(checkHtml(GOOD), [])
})

test('each thing a mail client drops or a layout must not use is reported', () => {
  const bad = (needle, html) => assert.ok(checkHtml(html).some((p) => p.includes(needle)), `${needle}: ${checkHtml(html)}`)
  bad('var(', GOOD.replace('</style>', '.b{color:var(--x)}</style>'))
  bad('<link', GOOD.replace('</head>', '<link rel="stylesheet" href="x.css"></head>'))
  bad('@font-face', GOOD.replace('</style>', '@font-face{font-family:X;src:url(x.woff2)}</style>'))
  bad('display:flex', GOOD.replace('<td>', '<td style="display:flex">'))
  bad('<script', GOOD.replace('</body>', '<script>1</script></body>'))
  bad('lang', GOOD.replace(' lang="en"', ''))
  bad('<title', GOOD.replace('<title>Verify</title>', ''))
  bad('width and height', GOOD.replace(' width="30" height="30"', ''))
  bad('alt', GOOD.replace(' alt=""', ''))
  bad('tracking pixel', GOOD.replace('</body>', '<img src="https://x.example/p.gif" width="1" height="1" alt=""></body>'))
  bad('bytes', GOOD.replace('</body>', `<!-- ${'x'.repeat(LIMITS.htmlBytes)} --></body>`))
})

test('the text twin: lines up to 72 characters, a URL may be longer, every link of the HTML is in it', () => {
  const html = GOOD
  const ok = 'Verify your email address\n\nhttps://my.efolusi.com/verify?token=abc\n'
  assert.deepEqual(checkText(ok, html), [])
  assert.ok(checkText('x'.repeat(73) + '\n\nhttps://my.efolusi.com/verify?token=abc', html).some((p) => p.includes('73')))
  assert.ok(checkText('Verify your email address', html).some((p) => p.includes('https://my.efolusi.com/verify?token=abc')))
  assert.ok(checkText(ok + 'Rp 149.000\n', html).some((p) => p.includes('no-break space')))
})

test('a render with sideways scroll, a short button, a wide card or tiny text fails', () => {
  const ok = { viewport: 375, scrollWidth: 375, card: { w: 343 }, button: { h: 44 }, minFont: 13 }
  assert.deepEqual(checkLayout(ok), [])
  assert.ok(checkLayout({ ...ok, scrollWidth: 400 }).some((p) => p.includes('sideways scroll')))
  assert.ok(checkLayout({ ...ok, button: { h: 40 } }).some((p) => p.includes('44')))
  assert.ok(checkLayout({ ...ok, viewport: 760, scrollWidth: 760, card: { w: 640 } }).some((p) => p.includes('600')))
  assert.ok(checkLayout({ ...ok, minFont: 11 }).some((p) => p.includes('12')))
  assert.deepEqual(checkLayout({ ...ok, button: null }), [])
})
