#!/usr/bin/env node
// What one import costs. check_size.mjs gates whole artifacts; this gates the entries a consumer imports, and
// the graph each one pulls in. It bundles every entry of the built package with rolldown (react and react-dom
// external, minified), the way an app bundler that shakes would, and fails when
//   - an entry grows past its recorded raw size (scripts/entry_size_budget.json, the same tolerance as the artifact gate), or
//   - a graph that should be small pulls in recharts (only the everything import may), or
//   - a one-component import pulls in the modules of another family (its own family, the icons and the runtime are allowed).
// Gzip is printed for context only.
//
//   node scripts/build_npm.mjs && node scripts/check_entry_size.mjs
//   node scripts/check_entry_size.mjs --update   # re-record the budget from the current sizes
//
// Not covered here: a Next.js client graph, where the barrel is not shaken. tests/fixtures/next-consumer holds that measurement.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { overBudget, TOLERANCE_BYTES } from './check_size.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const BUDGET = path.join(ROOT, 'scripts', 'entry_size_budget.json');
const FIVE = ['Button', 'Input', 'Badge', 'Card', 'Tabs'];

if (!fs.existsSync(path.join(DIST, 'index.js'))) {
  console.error('dist/ is missing: run node scripts/build_npm.mjs first');
  process.exit(1);
}

// name -> { source of the entry module, families the graph may touch (null: any), recharts allowed }
const entries = {
  'root: Button': { src: `export { Button } from '${DIST}/index.js';`, groups: ['forms', 'icons', 'runtime'] },
  'root: five components': { src: `export { ${FIVE.join(', ')} } from '${DIST}/index.js';`, groups: null },
  'deep path: forms/Button.js': {
    src: `export { Button } from '${DIST}/forms/Button.js';`,
    groups: ['forms', 'icons', 'runtime'],
  },
  'root: everything': { src: `export * from '${DIST}/index.js';`, groups: null, recharts: true },
};
const pkg = JSON.parse(fs.readFileSync(path.join(DIST, 'package.json'), 'utf8'));
for (const [key, value] of Object.entries(pkg.exports)) {
  if (!/^\.\/[\w-]+$/.test(key) || !value || typeof value !== 'object' || !/\/index\.js$/.test(value.default)) continue;
  const family = key.slice(2);
  entries[`entry: ${family}`] = {
    src: `export * from '${DIST}/${family}/index.js';`,
    groups: null,
    recharts: family === 'charts',
  };
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-entry-size-'));
const sizes = {};
const report = [];
const problems = [];
try {
  let n = 0;
  for (const [name, entry] of Object.entries(entries)) {
    const file = path.join(tmp, `entry-${n++}.mjs`);
    fs.writeFileSync(file, `${entry.src}\n`);
    const bundle = await rolldown({
      input: file,
      external: ['react', 'react-dom', /^react\//, /^react-dom\//],
      logLevel: 'silent',
    });
    const { output } = await bundle.generate({ format: 'esm', minify: true });
    const chunk = output.find((o) => o.type === 'chunk');
    const bytes = Buffer.byteLength(chunk.code);
    sizes[name] = bytes;
    report.push(
      `${name.padEnd(30)} ${String(bytes).padStart(8)} B  gzip ${String(zlib.gzipSync(chunk.code).length).padStart(7)} B  ${chunk.moduleIds.length} modules`,
    );
    if (!entry.recharts && chunk.moduleIds.some((id) => id.includes(`${path.sep}recharts${path.sep}`)))
      problems.push(`${name}: the graph pulls in recharts`);
    if (entry.groups) {
      const foreign = chunk.moduleIds
        .filter((id) => id.startsWith(`${DIST}${path.sep}`))
        .map((id) => path.relative(DIST, id).split(path.sep)[0])
        .filter((group) => !entry.groups.includes(group));
      if (foreign.length)
        problems.push(`${name}: the graph pulls in other families: ${[...new Set(foreign)].join(', ')}`);
    }
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(report.join('\n'));
if (process.argv.includes('--update')) {
  fs.writeFileSync(BUDGET, JSON.stringify(sizes, null, 2) + '\n');
  console.log(`entry size budget recorded (${Object.keys(sizes).length} entries)`);
} else {
  if (!fs.existsSync(BUDGET)) {
    console.error('no entry size budget; run: node scripts/check_entry_size.mjs --update');
    process.exit(1);
  }
  problems.push(...overBudget(sizes, JSON.parse(fs.readFileSync(BUDGET, 'utf8')), TOLERANCE_BYTES));
}
if (problems.length) {
  console.error(`\nentry size regression:\n  ${problems.join('\n  ')}`);
  console.error(
    'If a size growth is intended: node scripts/check_entry_size.mjs --update, then commit scripts/entry_size_budget.json.',
  );
  process.exit(1);
}
console.log('entry sizes and graphs are within budget');
