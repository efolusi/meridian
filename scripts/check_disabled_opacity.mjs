#!/usr/bin/env node
// One disabled rule (MD168). A rule for a disabled control dims with the token --opacity-disabled and nothing
// else. Fails on a literal opacity in a rule whose selector names a disabled state (:disabled,
// [aria-disabled], [data-disabled], a --disabled or -disabled class). `opacity:1` is allowed: it puts a
// control back to full strength where a flat pattern replaces the dimming (the primary Button, MD74).
//
//   node scripts/check_disabled_opacity.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SCAN } from './check_motion.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const DISABLED_SELECTOR = /disabled/;
const OPACITY = /(?<![\w-])opacity\s*:\s*([^;}]*)/g;

// Comments hold examples of what not to write; blank them, keeping the line count.
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

export function findDisabledOpacityLiterals(text) {
  const found = [];
  const clean = stripComments(text);
  for (const rule of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = rule[1].trim();
    if (!DISABLED_SELECTOR.test(selector)) continue;
    for (const o of rule[2].matchAll(OPACITY)) {
      const value = o[1].trim();
      if (value === 'var(--opacity-disabled)' || value === '1') continue;
      found.push({ line: clean.slice(0, rule.index).split('\n').length, selector, value });
    }
  }
  return found;
}

/** { file: [findings] } for every scanned file that has any. */
export function scanRepo() {
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter((f) => f && SCAN.test(f));
  const out = {};
  for (const file of files) {
    const found = findDisabledOpacityLiterals(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
    if (found.length) out[file] = found;
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const counts = scanRepo();
  const problems = Object.entries(counts).map(([file, found]) => `${file}\n${found.map((f) => `  ${f.line}: ${f.selector} { opacity: ${f.value} }`).join('\n')}`);
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error('\nA disabled control dims with var(--opacity-disabled), never a number. A flat pattern uses opacity:1 (STYLEGUIDE.md, States).');
    process.exit(1);
  }
  console.log('Disabled: every disabled rule reads --opacity-disabled.');
}
