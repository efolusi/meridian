import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkCopies, readPins, scan, scanVendored, sri } from './check_cdn_sri.mjs'
import { VENDORED, isCdnUrl, missingVendored } from './vendor_scripts.mjs'

const URL_A = 'https://unpkg.com/react@18.3.1/umd/react.production.min.js'
const HASH_A = 'sha384-AAAA'
const pins = new Map([[URL_A, HASH_A]])

test('readPins pairs each *_URL with the *_SRI that follows it', () => {
  const src = `var REACT_URL = "${URL_A}";\n  var REACT_SRI = "${HASH_A}";\n  var OTHER_URL = "x";`
  assert.deepEqual([...readPins(src)], [[URL_A, HASH_A]])
})

test('a tag with the pinned hash and crossorigin passes, attribute order aside', () => {
  assert.deepEqual(scan(`<script src="${URL_A}" integrity="${HASH_A}" crossorigin="anonymous"></script>`, pins), [])
  assert.deepEqual(scan(`<script crossorigin="anonymous" integrity="${HASH_A}" src="${URL_A}"></script>`, pins), [])
})

test('the concatenated snippet form used by the docs pages is checked too', () => {
  const ok = `'<' + SC + ' src="${URL_A}" integrity="${HASH_A}" crossorigin="anonymous"></' + SC + '>'`
  const bad = `'<' + SC + ' src="${URL_A}"></' + SC + '>'`
  assert.deepEqual(scan(ok, pins), [])
  assert.deepEqual(scan(bad, pins).map((p) => p.problem), ['missing integrity=', 'missing crossorigin="anonymous"'])
})

test('a wrong hash, an unpinned URL and a missing crossorigin each fail', () => {
  const wrong = scan(`<script src="${URL_A}" integrity="sha384-BBBB" crossorigin="anonymous"></script>`, pins)
  assert.match(wrong[0].problem, /does not match/)
  const unpinned = scan('<script src="https://cdn.jsdelivr.net/npm/x@1/x.js" integrity="sha384-C" crossorigin="anonymous"></script>', pins)
  assert.match(unpinned[0].problem, /not pinned/)
  const noCors = scan(`<script src="${URL_A}" integrity="${HASH_A}"></script>`, pins)
  assert.deepEqual(noCors.map((p) => p.problem), ['missing crossorigin="anonymous"'])
})

test('non-CDN hosts and the problem line number', () => {
  assert.deepEqual(scan('<script src="https://meridian.efolusi.com/_ds_bundle.js"></script>', pins), [])
  assert.equal(scan(`line one\n<script src="${URL_A}"></script>`, pins)[0].line, 2)
})

test('sri matches openssl dgst -sha384 -binary | base64', () => {
  assert.equal(sri(Buffer.from('abc')), 'sha384-ywB1P0WjXou1oD1pmsZQBycsMqsO3tFjGotgWkP/W+2AhgcroefMI1i67KE0yCWn')
})

const BYTES = Buffer.from('vendored')
const BYTES_SRI = sri(BYTES)
const readOne = (path) => (path === 'site/vendor/react-18.3.1/react.production.min.js' ? BYTES : undefined)

test('a vendored tag must name a file that exists and carry its hash', () => {
  const ok = `<script src="../../site/vendor/react-18.3.1/react.production.min.js" integrity="${BYTES_SRI}"></script>`
  assert.deepEqual(scanVendored(ok, 'showcases/tools/index.html', readOne), [])
  const smoke = `<script src="./vendor/react-18.3.1/react.production.min.js" integrity="${BYTES_SRI}"></script>`
  assert.deepEqual(scanVendored(smoke, 'site/_smoke.html', readOne), [])
  const missing = scanVendored('<script src="./vendor/babel-standalone-7.29.0/babel.min.js" integrity="sha384-x"></script>', 'site/_smoke.html', readOne)
  assert.match(missing[0].problem, /vendored file site\/vendor\/babel-standalone-7.29.0\/babel.min.js is missing/)
  const wrong = scanVendored('<script src="./vendor/react-18.3.1/react.production.min.js" integrity="sha384-x"></script>', 'site/_smoke.html', readOne)
  assert.match(wrong[0].problem, /does not match/)
  const none = scanVendored('<script src="./vendor/react-18.3.1/react.production.min.js"></script>', 'site/_smoke.html', readOne)
  assert.deepEqual(none.map((p) => p.problem), ['missing integrity='])
  const outside = scanVendored('<script src="../vendor/x.js" integrity="sha384-x"></script>', 'site/_smoke.html', readOne)
  assert.match(outside[0].problem, /does not resolve into site\/vendor/)
})

test('each copy must be pinned and hash to its pin', () => {
  const [url, file] = [...VENDORED][0]
  const read = (p) => (p === file ? BYTES : undefined)
  const problems = checkCopies(new Map([[url, BYTES_SRI]]), read)
  assert.ok(!problems.some((p) => p.startsWith(file)), problems.join('; '))
  assert.ok(problems.some((p) => /not pinned/.test(p)))
  assert.match(checkCopies(new Map([[url, 'sha384-other']]), read)[0], /hashes to/)
  assert.match(checkCopies(new Map([[url, BYTES_SRI]]), () => undefined)[0], /vendored copy is missing/)
})

test('the repo holds every vendored copy, and only the five CDN hosts count as CDN', () => {
  assert.deepEqual(missingVendored(new URL('..', import.meta.url).pathname), [])
  assert.equal(isCdnUrl('https://unpkg.com/react@18'), true)
  assert.equal(isCdnUrl('https://evil.unpkg.com/x'), false)
  assert.equal(isCdnUrl('http://127.0.0.1:8000/site/vendor/x.js'), false)
  assert.equal(isCdnUrl('not a url'), false)
})
