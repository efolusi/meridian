#!/usr/bin/env node
// Code is formatted by oxfmt (.oxfmtrc.json). The repo was written before there was a formatter, so most
// files do not match it yet and a mass reformat would bury every blame line. Instead the files that do not
// match today are listed in scripts/format_baseline.json, and the check is a ratchet:
//
//   - a file that is not in the baseline must be formatted (new files, and files that already were);
//   - a file in the baseline that now is formatted must leave the baseline (the list only shrinks).
//
// Format a file with `npm run format -- <file>` and remove it from the baseline in the same change.
//
//   node scripts/check_format.mjs                  check
//   node scripts/check_format.mjs --write-baseline rewrite the baseline from the tree (never to add files)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROOT, sourceFiles } from './static_scope.mjs';

export const BASELINE_FILE = 'scripts/format_baseline.json';
const OXFMT = `${ROOT}node_modules/.bin/oxfmt`;

/** What the formatter would change now, as tracked paths. */
export function unformatted(files = sourceFiles()) {
  try {
    execFileSync(OXFMT, ['-c', '.oxfmtrc.json', '--list-different', ...files], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: 'pipe',
      maxBuffer: 64 * 1024 * 1024,
    });
    return [];
  } catch (error) {
    if (error.status !== 1) throw error;
    return String(error.stdout).split('\n').filter(Boolean).sort();
  }
}

/** `fresh`: unformatted and not listed. `healed`: listed and now formatted. */
export function compareFormat(found, baseline) {
  const listed = new Set(baseline);
  const present = new Set(found);
  return {
    fresh: found.filter((file) => !listed.has(file)),
    healed: baseline.filter((file) => !present.has(file)),
  };
}

export function readBaseline() {
  return JSON.parse(readFileSync(new URL(`../${BASELINE_FILE}`, import.meta.url), 'utf8'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = unformatted();
  if (process.argv.includes('--write-baseline')) {
    const { reason } = readBaseline();
    writeFileSync(
      new URL(`../${BASELINE_FILE}`, import.meta.url),
      `${JSON.stringify({ reason, files: found }, null, 2)}\n`,
    );
    console.log(`Format: baseline rewritten with ${found.length} file(s).`);
    process.exit(0);
  }
  const { files: baseline } = readBaseline();
  const { fresh, healed } = compareFormat(found, baseline);
  if (fresh.length || healed.length) {
    if (fresh.length)
      console.error(`Not formatted (run: npm run format -- <file>):\n${fresh.map((f) => `  ${f}`).join('\n')}`);
    if (healed.length)
      console.error(
        `Formatted now, remove from ${BASELINE_FILE} (the list only shrinks):\n${healed.map((f) => `  ${f}`).join('\n')}`,
      );
    process.exit(1);
  }
  console.log(`Format: every source file is formatted except ${baseline.length} baselined file(s) (${BASELINE_FILE}).`);
}
