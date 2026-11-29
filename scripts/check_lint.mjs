#!/usr/bin/env node
// Lint with oxlint (.oxlintrc.json) over the hand-written code scripts/static_scope.mjs lists.
// Any finding fails. Unused declarations are counted by check_dead_code.mjs instead.
//
//   node scripts/check_lint.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT, sourceFiles } from './static_scope.mjs';

export const OXLINT = `${ROOT}node_modules/.bin/oxlint`;

/** oxlint's JSON diagnostics for `files`, under .oxlintrc.json plus any extra CLI flags. */
export function diagnostics(files, flags = []) {
  let out;
  try {
    out = execFileSync(OXLINT, ['-c', '.oxlintrc.json', '-f', 'json', ...flags, ...files], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: 'pipe',
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    if (error.status !== 1) throw error;
    out = error.stdout;
  }
  return JSON.parse(out).diagnostics;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = sourceFiles();
  const found = diagnostics(files);
  if (found.length) {
    for (const d of found) {
      const at = d.labels?.[0]?.span;
      console.error(`${d.filename}:${at?.line ?? 0}:${at?.column ?? 0} ${d.code}: ${d.message}`);
    }
    console.error(
      `\n${found.length} lint finding(s). Fix them, or add a rule override with its reason to .oxlintrc.json.`,
    );
    process.exit(1);
  }
  console.log(`Lint: ${files.length} source file(s), no findings.`);
}
