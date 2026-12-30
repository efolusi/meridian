#!/usr/bin/env node
// Fail when a built artifact grows past its recorded budget.
//
// The budget file records sizes; each artifact may exceed its record by
// TOLERANCE_BYTES, which only absorbs build noise. A wide tolerance let every PR add
// up to 4 KiB without a budget change, and the drift added up (main sat 3150 bytes over
// its record). Growth past the tolerance fails until someone runs --update and commits,
// so the budget change is reviewed in the PR that causes it. tests/check-size.test.mjs
// also checks that the budget and the table in guidelines/bundle-size.md agree.
//
// Raw bytes only. Gzip size depends on the tool and level, so it is reported for
// context but never gated.
//
//   node scripts/check_size.mjs           # fail on regression past budget
//   node scripts/check_size.mjs --update  # re-record the budget from current
//
// Runs after the build gates of the npm package and the sub-packages, so their
// dist/ folders exist. The bundle is committed.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET = path.join(ROOT, 'scripts', 'size_budget.json');
export const TOLERANCE_BYTES = 256;

function dirSize(dir) {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    total += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return total;
}

/** The artifacts the gate tracks, raw bytes. */
function measure() {
  const out = {};
  out['_ds_bundle.js'] = fs.statSync(path.join(ROOT, '_ds_bundle.js')).size;
  const css = path.join(ROOT, 'dist', 'components.css');
  if (fs.existsSync(css)) out['dist/components.css'] = fs.statSync(css).size;
  const dist = path.join(ROOT, 'dist');
  if (fs.existsSync(dist)) out['dist/ (npm total)'] = dirSize(dist);
  // The base stylesheet (MD210). Apps inline it as critical CSS in every page, so it carries the shared rules only;
  // the 404 rules sit in not-found.css. It is a source file: no build noise, so the tolerance is only a margin.
  out['tokens/base.css'] = fs.statSync(path.join(ROOT, 'tokens', 'base.css')).size;
  for (const name of ['cli', 'guard', 'icons', 'tokens']) {
    const built = path.join(ROOT, 'packages', name, 'dist');
    if (fs.existsSync(built)) out[`packages/${name}/dist/ (npm total)`] = dirSize(built);
  }
  // The MCP server has no build: npm packs the files its package.json lists, and the package.json itself.
  const mcp = path.join(ROOT, 'mcp');
  const { files } = JSON.parse(fs.readFileSync(path.join(mcp, 'package.json'), 'utf8'));
  out['mcp/ (npm total)'] = [...files, 'package.json'].reduce((sum, f) => sum + fs.statSync(path.join(mcp, f)).size, 0);
  return out;
}

/** Problems with `now` against the recorded `budget`; empty when within budget. */
export function overBudget(now, budget, tolerance = TOLERANCE_BYTES) {
  const over = [];
  for (const [k, actual] of Object.entries(now)) {
    const recorded = budget[k];
    if (recorded == null) { over.push(`${k}: not in the budget (run --update to adopt it)`); continue; }
    if (actual > recorded + tolerance) over.push(`${k}: ${actual} > ${recorded} + ${tolerance} bytes tolerance (+${actual - recorded})`);
  }
  // An artifact that vanishes from the build is a change too, not a pass.
  for (const k of Object.keys(budget)) if (now[k] == null) over.push(`${k}: in the budget but not built`);
  return over;
}

// Only measure when run as a script; tests import overBudget.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

function main() {
  const now = measure();

  if (process.argv.includes('--update')) {
    fs.writeFileSync(BUDGET, JSON.stringify(now, null, 2) + '\n');
    console.log('size budget recorded:');
    for (const [k, v] of Object.entries(now)) console.log(`  ${k}: ${v} bytes`);
    process.exit(0);
  }

  if (!fs.existsSync(BUDGET)) {
    console.error('no size budget; run: node scripts/check_size.mjs --update');
    process.exit(1);
  }
  const budget = JSON.parse(fs.readFileSync(BUDGET, 'utf8'));

  const over = overBudget(now, budget);
  if (over.length) {
    console.error('size regression past budget:\n  ' + over.join('\n  '));
    console.error('If intentional: node scripts/check_size.mjs --update, then commit scripts/size_budget.json.');
    process.exit(1);
  }

  const gz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, '_ds_bundle.js'))).length;
  const headroom = Object.entries(now)
    .map(([k, v]) => `${k} ${v}/${budget[k]}+${TOLERANCE_BYTES}`)
    .join(', ');
  console.log(`within size budget (${headroom}; bundle gzip ~${gz})`);
}
