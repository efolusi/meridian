#!/usr/bin/env node
// A pressable component has its states (MD-M1, 2026-12 motion and feel audit: 70 of 86 interactive components had no
// pressed state). Reads every component's CSS and reports, for each element that is pressed (a rule with
// `cursor: pointer`), the states it does not draw:
//
//   pressed       the element has no `:active` rule
//   hover         the element has no `:hover` rule
//   plainHover    the component writes `:hover` outside `@media (hover:hover)`: a touch screen would keep it after a tap
//   focusVisible  the component has no `:focus-visible` (or `:focus`) rule at all
//   disabled      the component's markup takes `disabled` and its CSS has no disabled rule (`:disabled`, `[aria-disabled]`, `[data-disabled]`)
//   loading       the component renders a `type="submit"` control and takes no `loading` prop
//
// A gap that is on purpose goes in scripts/state_coverage_allowlist.json as { "<kind>": { "<key>": "<reason>" } }.
// The list only shrinks: a gap that is not listed fails, and so does an entry that no longer has a gap.
//
//   node scripts/state_coverage.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ALLOWLIST_FILE = 'scripts/state_coverage_allowlist.json';
const ROOT = new URL('..', import.meta.url).pathname;

const blank = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

// A rule inside an @media block is read as its own rule.
export function rulesOf(text) {
  const out = [];
  for (const m of blank(text).matchAll(/([^{};`]+)\{([^{}]*)\}/g)) out.push({ selector: m[1].trim(), body: m[2] });
  return out;
}

// "a, b:is(c, d)" -> ["a", "b:is(c, d)"]: split on the commas that sit outside brackets.
export function splitSelectors(list) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of list) {
    if (ch === '(' || ch === '[') depth += 1;
    if (ch === ')' || ch === ']') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

const STATE = /^:(hover|active|focus-visible|focus|disabled|checked|focus-within|not|is|where)\b/;
// The selector with its state pseudo-classes (and their arguments) and attribute states taken out: what element it names.
export function baseOf(selector) {
  let out = '';
  for (let i = 0; i < selector.length;) {
    const m = STATE.exec(selector.slice(i));
    if (!m) {
      out += selector[i];
      i += 1;
      continue;
    }
    i += m[0].length;
    if (selector[i] === '(') {
      let depth = 0;
      do {
        if (selector[i] === '(') depth += 1;
        else if (selector[i] === ')') depth -= 1;
        i += 1;
      } while (depth > 0 && i < selector.length);
    }
  }
  return out
    .replace(/\[(data-state|aria-[\w-]+|data-[\w-]+|disabled)[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// The selector with every :not(...) taken out, so a state named only to be excluded (`:active:not(:disabled)`) is not read as a state the element draws.
export function withoutNot(selector) {
  let out = '';
  for (let i = 0; i < selector.length;) {
    if (selector.startsWith(':not(', i)) {
      let depth = 0;
      i += 4;
      do {
        if (selector[i] === '(') depth += 1;
        else if (selector[i] === ')') depth -= 1;
        i += 1;
      } while (depth > 0 && i < selector.length);
    } else {
      out += selector[i];
      i += 1;
    }
  }
  return out;
}

// The text with every `@media (hover:hover){...}` block removed.
export function outsideHoverMedia(text) {
  const clean = blank(text);
  let out = '';
  let last = 0;
  const re = /@media\s*\(hover:\s*hover\)\s*\{/g;
  let m;
  while ((m = re.exec(clean))) {
    out += clean.slice(last, m.index);
    let depth = 1;
    let j = m.index + m[0].length;
    for (; j < clean.length && depth > 0; j += 1) {
      if (clean[j] === '{') depth += 1;
      else if (clean[j] === '}') depth -= 1;
    }
    last = j;
    re.lastIndex = j;
  }
  return out + clean.slice(last);
}

export function componentFiles() {
  return execFileSync('git', ['ls-files', '-z', 'components'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0')
    .filter((f) => f.endsWith('.jsx') && f !== 'components/runtime/runtime.jsx');
}

// The CSS a component injects: the template literals named CSS, CSS_*, and the like.
const cssOf = (text) => (text.match(/const [A-Z_]*CSS[A-Z_]* = `[\s\S]*?`;/g) ?? []).join('\n');

/** The gaps of one component: { pressed, hover, plainHover, focusVisible, disabled, loading } as lists of keys. `name` is "group/File.jsx". */
export function gapsOf(name, text) {
  const gaps = { pressed: [], hover: [], plainHover: [], focusVisible: [], disabled: [], loading: [] };
  const css = cssOf(text);
  const rules = rulesOf(css);
  const has = (state, base) =>
    rules.some((r) => state.test(r.selector) && splitSelectors(r.selector).some((s) => baseOf(s) === base));
  let pressable = false;
  for (const r of rules) {
    if (!/cursor:\s*pointer/.test(r.body)) continue;
    for (const selector of splitSelectors(r.selector)) {
      if (/:(hover|active|focus|disabled)/.test(selector)) continue;
      const base = baseOf(selector);
      if (!base) continue;
      pressable = true;
      if (!has(/:active/, base)) gaps.pressed.push(`${name} ${selector}`);
      if (!has(/:hover/, base)) gaps.hover.push(`${name} ${selector}`);
    }
  }
  if (!pressable) return gaps;
  if (/:hover/.test(outsideHoverMedia(css))) gaps.plainHover.push(name);
  if (!/:focus-visible|:focus-within|:focus\b/.test(css)) gaps.focusVisible.push(name);
  // A control that can be disabled (its markup takes `disabled`) draws it. A link, a header or a chip that never is, is not a gap.
  const markup = text.replace(/const [A-Z_]*CSS[A-Z_]* = `[\s\S]*?`;/g, '');
  const canBeDisabled = /(^|[^[:\w-])disabled\b|aria-disabled|data-disabled/.test(markup);
  if (
    canBeDisabled &&
    !rules.some((r) => /:disabled|\[disabled|\[aria-disabled|\[data-disabled|--disabled/.test(withoutNot(r.selector)))
  )
    gaps.disabled.push(name);
  if (/type=["']submit|type:\s*["']submit/.test(text) && !/\bloading\b/.test(text)) gaps.loading.push(name);
  return gaps;
}

export function findGaps(files = componentFiles()) {
  const all = { pressed: [], hover: [], plainHover: [], focusVisible: [], disabled: [], loading: [] };
  for (const file of files) {
    const found = gapsOf(file.replace('components/', ''), readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
    for (const kind of Object.keys(all)) all[kind].push(...found[kind]);
  }
  return all;
}

export function allowlist() {
  return JSON.parse(readFileSync(new URL(`../${ALLOWLIST_FILE}`, import.meta.url), 'utf8'));
}

/** Problems: a gap with no entry, an entry with no gap, an entry with no reason. */
export function problems(gaps = findGaps(), listed = allowlist()) {
  const out = [];
  for (const kind of Object.keys(gaps)) {
    const entries = listed[kind] ?? {};
    for (const key of gaps[kind])
      if (!entries[key]) out.push(`${kind}: ${key} is missing the state and has no allowlist entry`);
    for (const [key, reason] of Object.entries(entries)) {
      if (!gaps[kind].includes(key))
        out.push(
          `${kind}: ${key} is on the allowlist but has no gap any more; remove the entry (the list only shrinks)`,
        );
      else if (typeof reason !== 'string' || reason.trim().split(/\s+/).length < 4)
        out.push(`${kind}: ${key} has no reason (write why in a sentence)`);
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = problems();
  if (found.length) {
    console.error(found.join('\n'));
    process.exit(1);
  }
  const gaps = findGaps();
  console.log(
    `State coverage: every pressable element draws its states (${Object.entries(gaps)
      .map(([k, v]) => `${v.length} ${k}`)
      .join(', ')} allowlisted).`,
  );
}
