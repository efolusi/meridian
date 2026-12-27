import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oklchToRgb } from './oklch.mjs';

const close = (got, want, label) => {
  for (const [k, v] of Object.entries(want)) assert.ok(Math.abs(got[k] - v) <= 0.6, `${label}: ${k} ${got[k]} vs ${v}`);
};
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) });

test('white, black and grey', () => {
  close(oklchToRgb('oklch(1 0 0)'), { r: 255, g: 255, b: 255, a: 1 }, 'white');
  close(oklchToRgb('oklch(0 0 0)'), { r: 0, g: 0, b: 0 }, 'black');
  close(oklchToRgb('oklch(0.568707 0 none)'), { r: 119, g: 119, b: 119 }, 'grey #777');
});
test('sRGB primaries (CSS Color 4 values)', () => {
  close(oklchToRgb('oklch(0.627955 0.257683 29.2339)'), hex('#ff0000'), 'red');
  close(oklchToRgb('oklch(0.86644 0.294827 142.4953)'), hex('#00ff00'), 'lime');
  close(oklchToRgb('oklch(0.452014 0.313214 264.052)'), hex('#0000ff'), 'blue');
});
// Forward sRGB -> OKLab with the CSS Color 4 matrices, written apart from the module, for round trips.
const toOklch = (h) => {
  const lin = Object.values(hex(h)).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const [r, g, b] = lin;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return `oklch(${L} ${Math.hypot(A, B)} ${((Math.atan2(B, A) * 180) / Math.PI + 360) % 360})`;
};
test('the token hex values round-trip through oklch', () => {
  // copper-500 (light accent), the light and dark focus ring fallbacks, and the dark card.
  for (const h of ['#CD8F69', '#7A4E2B', '#DBA582', '#26201B']) close(oklchToRgb(toOklch(h)), hex(h), h);
});
test('the dark focus ring Chromium computed in CI is the copper the hex fallback names', () => {
  // CI run 52103738013: oklch(0.763618 0.0798992 54.1908); #DBA582 is 219, 165, 130.
  close(oklchToRgb('oklch(0.763618 0.0798992 54.1908)'), { r: 219, g: 165, b: 130 }, 'dark ring');
});
test('percent, alpha and clipping', () => {
  close(oklchToRgb('oklch(100% 0% 0 / 0.5)'), { r: 255, g: 255, b: 255, a: 0.5 }, 'percent and alpha');
  const out = oklchToRgb('oklch(0.9 0.4 145)');
  for (const k of ['r', 'g', 'b']) assert.ok(out[k] >= 0 && out[k] <= 255, 'out of gamut is clipped');
});
test('not oklch is null', () => {
  for (const s of ['rgb(0, 0, 0)', 'oklch(a b c)', 'oklch(1 0)', '']) assert.equal(oklchToRgb(s), null);
});
