// Turns a computed `oklch(L C H)` or `oklch(L C H / A)` string into sRGB, as Chromium serialises a relative colour
// such as `oklch(from var(--accent) 0.764 calc(c * 0.87) calc(h + 2))`. Returns { r, g, b, a } with channels 0-255
// (unrounded) and a 0-1, or null when the string is not oklch(). OKLab to linear sRGB uses the matrices of CSS Color 4;
// a channel outside sRGB is clipped, as Chromium does when it paints. The function holds no outside reference, so a
// check can pass its source into a page (`oklchToRgb.toString()`).
export function oklchToRgb(s) {
  const m = /^oklch\(\s*([^\s/)]+)\s+([^\s/)]+)\s+([^\s/)]+)\s*(?:\/\s*([^\s)]+)\s*)?\)$/.exec(String(s).trim());
  if (!m) return null;
  const num = (v, pct) => (v === 'none' ? 0 : v.endsWith('%') ? (parseFloat(v) / 100) * pct : parseFloat(v));
  const L = num(m[1], 1);
  const C = num(m[2], 0.4);
  const H = (num(m[3], 1) * Math.PI) / 180;
  const a = m[4] === undefined ? 1 : num(m[4], 1);
  if (![L, C, H, a].every(Number.isFinite)) return null;
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const mm = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const k = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * k,
    -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * k,
    -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * k,
  ];
  const [r, g, b] = lin.map((v) => {
    const e = Math.abs(v) <= 0.0031308 ? 12.92 * v : Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055);
    return Math.min(1, Math.max(0, e)) * 255;
  });
  return { r, g, b, a };
}
