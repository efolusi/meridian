#!/usr/bin/env node
// A real Next.js build of the package, the case the size gate of the entries cannot see: the barrel in a client graph that
// does not shake, and a Server Component importing the package's components.
//
// It packs dist/ (npm pack), copies tests/fixtures/next-consumer to a temporary folder, installs the fixture there (this is
// the only check that installs `next`, so it needs the network and takes minutes), runs `next build`, and fails when
//   - the build fails: importing the package from a Server Component, or from a client page, is not a build error, or
//   - /client-deep (deep paths) loads more JavaScript than /client (the root barrel), or
//   - /light (base.css, the CSS files of SkipLink and Button, two glyphs passed from a Server Component) does not draw
//     its two icons in the server HTML, or its stylesheets lack the rules of its components or carry another's, or
//   - the First Load JS of a route grows past its recorded size (tests/fixtures/next-consumer/budget.json, 2 kB tolerance).
//
//   node scripts/build_npm.mjs && node scripts/check_next_fixture.mjs [--update]
//
// Not part of `npm run check`: CI runs it in its own job, and it can be run by hand when the package's imports change.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = path.join(ROOT, 'tests', 'fixtures', 'next-consumer');
const BUDGET = path.join(FIXTURE, 'budget.json');
const TOLERANCE_BYTES = 2000;

if (!fs.existsSync(path.join(ROOT, 'dist', 'index.js'))) {
  console.error('dist/ is missing: run node scripts/build_npm.mjs first');
  process.exit(1);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-next-fixture-'));
const run = (cmd, args, cwd, extra = {}) => {
  const r = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', CI: '1' },
    maxBuffer: 64 * 1024 * 1024,
    ...extra,
  });
  return r;
};

let output = '';
let light = null;
try {
  fs.cpSync(FIXTURE, path.join(tmp, 'app-copy'), {
    recursive: true,
    filter: (src) => !/node_modules|\.next/.test(src),
  });
  const dir = path.join(tmp, 'app-copy');
  const pack = run('npm', ['pack', path.join(ROOT, 'dist'), '--pack-destination', tmp, '--silent'], ROOT);
  if (pack.status !== 0) throw new Error(`npm pack failed: ${pack.stderr}`);
  fs.copyFileSync(path.join(tmp, pack.stdout.trim().split('\n').pop()), path.join(dir, 'meridian.tgz'));
  console.log('installing the fixture (needs the network)...');
  // next and react come from the fixture's lockfile, so a run does not drift with transitive releases; the packed package is added after.
  const install = run('npm', ['ci', '--no-audit', '--no-fund', '--ignore-scripts', '--loglevel=error'], dir);
  if (install.status !== 0) throw new Error(`install failed:\n${install.stderr.slice(-2000)}`);
  const add = run(
    'npm',
    ['install', '--no-save', '--no-audit', '--no-fund', '--ignore-scripts', '--loglevel=error', './meridian.tgz'],
    dir,
  );
  if (add.status !== 0) throw new Error(`installing the packed package failed:\n${add.stderr.slice(-2000)}`);
  console.log('next build...');
  const build = run(path.join(dir, 'node_modules', '.bin', 'next'), ['build'], dir);
  output = `${build.stdout}\n${build.stderr}`;
  if (build.status !== 0) {
    console.error(output.slice(-4000));
    throw new Error(
      "next build failed: a module without the 'use client' directive may use client-only React, the entries do not resolve, or a page passes an icon name with no IconNames above it (the prerender error above names it)",
    );
  }
  // The prerendered /light page and the stylesheets it links.
  const html = fs.readFileSync(path.join(dir, '.next', 'server', 'app', 'light.html'), 'utf8');
  const css = [...html.matchAll(/<link rel="stylesheet" href="\/_next\/([^"]+\.css)"/g)]
    .map(([, href]) => fs.readFileSync(path.join(dir, '.next', href), 'utf8'))
    .join('\n');
  light = { html, css };
} catch (e) {
  fs.rmSync(tmp, { recursive: true, force: true });
  console.error(String(e.message || e));
  process.exit(1);
}
fs.rmSync(tmp, { recursive: true, force: true });

const toBytes = (n, unit) => Math.round(Number(n) * ({ B: 1, kB: 1000, MB: 1e6 }[unit] || 1));
const routes = {};
for (const line of output.split('\n')) {
  const m = /^[┌├└]\s+\S+\s+(\/\S*)\s+([\d.]+)\s+(B|kB|MB)\s+([\d.]+)\s+(B|kB|MB)\s*$/.exec(line.trim());
  if (m) routes[m[1]] = toBytes(m[4], m[5]);
}
console.log(
  output
    .split('\n')
    .filter((l) => /^[┌├└]|Route \(app\)|First Load/.test(l.trim()))
    .join('\n'),
);
const problems = [];
for (const r of ['/client', '/client-deep', '/server', '/light'])
  if (routes[r] == null) problems.push(`the build output has no line for ${r}`);
if (!problems.length && routes['/client-deep'] > routes['/client'])
  problems.push(
    `/client-deep (${routes['/client-deep']} B) loads more than /client (${routes['/client']} B): deep paths must not cost more than the barrel`,
  );
if (light) {
  const button = /<button[^>]*class="ef-btn[^"]*"[^>]*>([\s\S]*?)<\/button>/.exec(light.html);
  if (!button || (button[1].match(/<svg/g) || []).length !== 2)
    problems.push('/light: the server HTML of the Button does not draw its two glyphs');
  for (const rule of ['.ef-skip{', '.ef-btn{', '@layer meridian', '--surface-page'])
    if (!light.css.includes(rule)) problems.push(`/light: its stylesheets lack ${rule}`);
  for (const other of ['.ef-dialog', '.ef-card{', '.ef-badge{'])
    if (light.css.includes(other))
      problems.push(`/light: its stylesheets carry ${other}, the CSS of a component it does not use`);
}
if (process.argv.includes('--update')) {
  fs.writeFileSync(BUDGET, JSON.stringify(routes, null, 2) + '\n');
  console.log('First Load JS recorded in tests/fixtures/next-consumer/budget.json');
} else if (!problems.length) {
  if (!fs.existsSync(BUDGET)) problems.push('no budget: run node scripts/check_next_fixture.mjs --update');
  else {
    const budget = JSON.parse(fs.readFileSync(BUDGET, 'utf8'));
    for (const [r, size] of Object.entries(routes))
      if (budget[r] != null && size > budget[r] + TOLERANCE_BYTES)
        problems.push(`${r}: First Load JS ${size} B > ${budget[r]} B + ${TOLERANCE_BYTES} B`);
  }
}
if (problems.length) {
  console.error(`next fixture:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`next fixture: built; First Load JS per route ${JSON.stringify(routes)}`);
