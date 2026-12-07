#!/usr/bin/env node
// Which component modules could do without the 'use client' directive? A report, not a gate: it changes nothing and exits 0.
//
//   node scripts/build_npm.mjs && node scripts/report_client_boundary.mjs
//
// The rule (scripts/client_boundary.mjs) is run twice. On the compiled npm modules, where the CSS injection is stripped,
// it clears 30 of 137. On the sources, which the registry copies and the CDN bundle keep, it clears 1: the other 29 call
// injectEfCss(), a function of the client runtime. A module without the directive that a product copies from the registry
// and renders from a Server Component would call a client function on the server, so the directive stays on all of them.
// Measured on a product's web app (28 routes, Next 15.5): removing it from 31 modules changed no route's First Load JS and the
// client JavaScript of the whole build by 513 bytes (0.04 percent), so there is nothing to gain by taking that risk.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyseClientBoundary } from './client_boundary.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function scan(dir, ext, skip) {
  const clear = [];
  let total = 0;
  for (const group of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!group.isDirectory() || skip.includes(group.name)) continue;
    for (const f of fs
      .readdirSync(path.join(dir, group.name))
      .filter((x) => x.endsWith(ext) && x !== 'index.js' && x !== '_svg.js')) {
      total += 1;
      if (!analyseClientBoundary(fs.readFileSync(path.join(dir, group.name, f), 'utf8')).needs)
        clear.push(`${group.name}/${f}`);
    }
  }
  return { total, clear };
}

const sources = scan(path.join(ROOT, 'components'), '.jsx', ['runtime']);
console.log(
  `sources: ${sources.clear.length} of ${sources.total} modules need no directive by the rule: ${sources.clear.join(', ') || 'none'}`,
);
const dist = path.join(ROOT, 'dist');
if (fs.existsSync(dist)) {
  const built = scan(dist, '.js', ['runtime', 'assets', 'tokens', 'browser']);
  console.log(
    `npm build: ${built.clear.length} of ${built.total} modules need no directive by the rule (CSS injection stripped): ${built.clear.join(', ')}`,
  );
} else {
  console.log('npm build: dist/ is missing; run node scripts/build_npm.mjs first');
}
console.log('The directive stays on every module: see the comment at the top of this script.');
