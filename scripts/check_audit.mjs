#!/usr/bin/env node
// What a site installs with each published package, audited. For every package the release publishes, this resolves
// its runtime dependencies on their own in a temporary folder (npm install --package-lock-only: no download, no
// script), as a fresh install of that package would, and fails when `npm audit --omit=dev` reports a high or critical
// advisory there. Development dependencies of this repository never reach a site, so they are not counted.
//
//   node scripts/build_npm.mjs && node scripts/check_audit.mjs
//
// It needs the network (the registry's metadata and the advisory database), so it is not part of `npm run check`:
// CI runs it in the gates job.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The published packages and where their manifest is once built.
const PACKAGES = [
  'dist',
  'packages/tokens/dist',
  'packages/icons/dist',
  'packages/guard/dist',
  'packages/cli/dist',
  'mcp',
];

/** The high and critical advisories in a fresh resolution of `dependencies`: [{ name, severity, ids }]. */
export function auditDependencies(dependencies) {
  if (!Object.keys(dependencies).length) return [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-audit-'));
  try {
    fs.writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'meridian-audit-probe', private: true, dependencies }, null, 2),
    );
    const npm = (args) => spawnSync('npm', args, { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const lock = npm([
      'install',
      '--package-lock-only',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      '--loglevel=error',
    ]);
    if (lock.status !== 0)
      throw new Error(`resolving ${JSON.stringify(dependencies)} failed:\n${lock.stderr.slice(-1500)}`);
    const audit = npm(['audit', '--omit=dev', '--json']);
    const report = JSON.parse(audit.stdout || '{}');
    if (!report.vulnerabilities)
      throw new Error(`npm audit gave no report:\n${(audit.stderr || audit.stdout).slice(-1500)}`);
    return Object.entries(report.vulnerabilities)
      .filter(([, v]) => v.severity === 'high' || v.severity === 'critical')
      .map(([name, v]) => ({
        name,
        severity: v.severity,
        ids: v.via.filter((x) => typeof x === 'object').map((x) => x.url.split('/').pop()),
      }));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = [];
  const lines = [];
  for (const rel of PACKAGES) {
    const manifest = path.join(ROOT, rel, 'package.json');
    if (!fs.existsSync(manifest)) {
      problems.push(`${rel}/package.json is missing: build the packages first`);
      continue;
    }
    const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    const found = auditDependencies(pkg.dependencies || {});
    lines.push(
      `${pkg.name}: ${Object.keys(pkg.dependencies || {}).length} dependencies, ${found.length} high or critical`,
    );
    for (const f of found)
      problems.push(`${pkg.name}: ${f.name} (${f.severity}, ${f.ids.join(', ') || 'through a dependency'})`);
  }
  console.log(lines.join('\n'));
  if (problems.length) {
    console.error(`audit of the published packages:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log('audit: no high or critical advisory in what the published packages install');
}
